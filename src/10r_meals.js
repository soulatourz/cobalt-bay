// ============================================================
// Sitting down, eating and drinking. Seats are wherever the city has them: chairs, booths and benches in the
// restaurants, cafés and bars, stools along the bars, the café tables out front, the bus benches, and at home the
// sofa, the dining chairs, the stools at the bar and the kitchen island, and the loungers by the pool. E near a free
// one sits you down; E again and you get up. Order food and you take it to a free table and eat it there (a burger
// in your hands, or a plate and a fork), a drink between bites; a coffee and a pastry at a café; a drink at the bar,
// on a stool if one's free; a hot dog or tacos from a cart, eaten standing. E while you eat finishes it off.
// ============================================================
// seated at a table, leaning in to eat (the arms are placed by IK)
POSES.dine = mkPose({ ground: 0, hipY: 0.5, bodyPitch: -0.04, sX: 0.14, nX: 0.14, lFl0: -1.36, lAb0: 0.1, lYw0: 0.06, kFl0: 1.5, fFl0: 0.12, lFl1: -1.3, lAb1: 0.07, lYw1: -0.04, kFl1: 1.42, fFl1: 0.16, aFl0: -0.7, aAb0: 0.2, aFl1: -0.7, aAb1: 0.2, eFl0: -1.4, eFl1: -1.4 });
// on a bar stool: higher up, the feet on the rung, leaning on the counter
POSES.stool = mkPose({ ground: 0, hipY: 0.8, bodyPitch: -0.02, sX: 0.1, nX: 0.08, lFl0: -1.2, lAb0: 0.14, kFl0: 1.75, fFl0: 0.35, lFl1: -1.12, lAb1: 0.1, kFl1: 1.65, fFl1: 0.3, aFl0: -0.55, aAb0: 0.18, aYw0: 0.3, eFl0: -1.1, aFl1: -0.55, aAb1: 0.18, aYw1: 0.3, eFl1: -1.1 });
// sunk into a sofa: leaning back, an arm along the back
POSES.sofa = mkPose({ ground: 0, hipY: 0.46, bodyPitch: -0.34, sX: 0.0, nX: 0.22, lFl0: -1.15, lAb0: 0.16, kFl0: 1.2, fFl0: 0.1, lFl1: -1.05, lAb1: 0.12, kFl1: 1.05, fFl1: 0.15, aFl0: -0.35, aAb0: 0.25, aYw0: 0.3, eFl0: -1.0, aFl1: -0.2, aAb1: 1.1, aYw1: 0.1, eFl1: -0.6 });
// in the hot tub: sitting low on the bench inside, the arms out along the rim
POSES.tub = mkPose({ ground: 0, hipY: 0.45, bodyPitch: -0.3, sX: -0.05, nX: 0.1, lFl0: -1.1, lAb0: 0.25, kFl0: 0.9, fFl0: 0.3, lFl1: -1.0, lAb1: 0.2, kFl1: 0.8, fFl1: 0.3, aFl0: -0.15, aAb0: 1.25, aYw0: -0.2, eFl0: -0.35, aFl1: -0.15, aAb1: 1.25, aYw1: -0.2, eFl1: -0.35 });
// what you can eat and drink: how it's served (in the hand, on a plate with a fork, only a drink), what with, how much it does
const MEALS = {
  burger: { hand: 'burger', side: 'fries', drink: 'cola', heal: 40, text: 'A burger and fries. Exactly what you needed.' },
  tacos: { hand: 'taco', drink: 'horchata', heal: 40, text: 'Three tacos and a horchata. Perfect.' },
  bowl: { fork: true, bowl: true, drink: 'tea', heal: 40, text: 'A steaming bowl. You feel better already.' },
  plate: { fork: true, drink: 'water', heal: 45, text: 'Steak and greens, the way you like it.' },
  coffee: { hand: 'pastry', drink: 'coffee', heal: 15, text: 'A flat white and a croissant. The day looks better already.' },
  drink: { drink: 'beer', heal: 5, text: 'Cold, and it goes down easy.', tipsy: 0.34 },
  cocktail: { drink: 'cocktail', heal: 5, text: 'Your own bar, your own pour.', tipsy: 0.3 },
  hotdog: { hand: 'hotdog', heal: 15, text: 'A hot dog with everything.' },
  cart: { hand: 'taco', heal: 15, text: 'Street food. Just right.' },
  cup: { drink: 'coffee', heal: 6, text: 'Strong and hot. Exactly right.' },
};
// ---------- the props: plates, food, glasses and cups, built from simple shapes ----------
const MealProps = {
  M: null,
  mats() {
    if (this.M) return this.M;
    const S = (c, r = 0.6, m = 0, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, o));
    this.M = {
      china: S(0xf4f2ee, 0.25), bun: S(0xc88a40, 0.7), patty: S(0x4a2a1a, 0.85), cheese: S(0xf2b830, 0.5), lettuce: S(0x5aa83a, 0.7),
      fries: S(0xf2c050, 0.7), red: S(0xc8281e, 0.55), steel: S(0xd0d4d8, 0.25, 0.9), steak: S(0x6a3a22, 0.8), greens: S(0x4a8a2a, 0.75),
      noodle: S(0xf2d898, 0.6), broth: S(0xb8702a, 0.3), tortilla: S(0xe8d090, 0.75), meat: S(0x7a3a20, 0.8), pastry: S(0xd8962e, 0.65),
      sausage: S(0x9a3a20, 0.5), mustard: S(0xe8c020, 0.5), glass: S(0xdfe8ee, 0.05, 0, { transparent: true, opacity: 0.32, depthWrite: false }),
      cola: S(0x2a120a, 0.15), juice: S(0xe8962a, 0.2), water: S(0xbcd6e4, 0.05, 0, { transparent: true, opacity: 0.4, depthWrite: false }),
      beer: S(0xd89a28, 0.15, 0, { transparent: true, opacity: 0.85 }), foam: S(0xf6f0e0, 0.6), coffee: S(0x3a2214, 0.2), tea: S(0x8a4a1a, 0.2),
      juice: S(0xf29a1a, 0.2, 0, { transparent: true, opacity: 0.92 }), milk: S(0xf6f4ee, 0.35), wine: S(0x5a0a1a, 0.1, 0, { transparent: true, opacity: 0.9 }), white: S(0xe8d890, 0.1, 0, { transparent: true, opacity: 0.8 }), water: S(0xd8eef6, 0.05, 0, { transparent: true, opacity: 0.35 }),
      dough: S(0xe8c070, 0.7), egg: S(0xfaf6ea, 0.4), yolk: S(0xf6b81a, 0.3), sauce: S(0xa8281a, 0.5), rice: S(0xf6f2e6, 0.8), chicken: S(0xe2b884, 0.7), salmon: S(0xf08a5a, 0.55), cream: S(0xf6efe2, 0.5), chips: S(0xf2c24a, 0.6),
      horchata: S(0xf2ead8, 0.4), cocktail: S(0xe84a6a, 0.15, 0, { transparent: true, opacity: 0.8 }), bottle: S(0x2a4a1a, 0.15, 0.1), napkin: S(0xe8e4dc, 0.9),
    };
    return this.M;
  },
  mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; },
  cyl(r0, r1, h, seg = 16) { return new THREE.CylinderGeometry(r0, r1, h, seg); },
  // food in the hand: its middle is the grip point
  burger() {
    const M = this.mats(), g = new THREE.Group(), c = (r0, r1, h, mat, y) => g.add(this.mesh(this.cyl(r0, r1, h, 18), mat, 0, y, 0));
    c(0.055, 0.058, 0.022, M.bun, -0.03); c(0.06, 0.06, 0.016, M.patty, -0.012); c(0.062, 0.062, 0.004, M.cheese, -0.002); c(0.063, 0.063, 0.006, M.lettuce, 0.004);
    const top = this.mesh(new THREE.SphereGeometry(0.058, 18, 8, 0, TAU, 0, Math.PI / 2), M.bun, 0, 0.007, 0); top.scale.y = 0.62; g.add(top);
    return g;
  },
  taco() {
    const M = this.mats(), g = new THREE.Group();
    const shell = this.mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 16, 1, true, 0, Math.PI), M.tortilla); shell.rotation.z = Math.PI / 2; shell.material.side = THREE.DoubleSide; g.add(shell);
    g.add(this.mesh(new THREE.BoxGeometry(0.09, 0.025, 0.05), M.meat, 0, -0.025, 0), this.mesh(new THREE.BoxGeometry(0.085, 0.015, 0.045), M.lettuce, 0, -0.005, 0));
    return g;
  },
  hotdog() {
    const M = this.mats(), g = new THREE.Group();
    const bun = this.mesh(new THREE.CapsuleGeometry(0.026, 0.13, 4, 10), M.bun); bun.rotation.z = Math.PI / 2; bun.scale.set(1, 1, 1.25); g.add(bun);
    const s = this.mesh(new THREE.CapsuleGeometry(0.014, 0.16, 4, 8), M.sausage, 0, 0.02, 0); s.rotation.z = Math.PI / 2; g.add(s);
    const m = this.mesh(new THREE.BoxGeometry(0.14, 0.004, 0.008), M.mustard, 0, 0.035, 0); g.add(m);
    return g;
  },
  pastry() {
    const M = this.mats(), g = new THREE.Group();
    const p = this.mesh(new THREE.CapsuleGeometry(0.028, 0.08, 4, 10), M.pastry); p.rotation.z = Math.PI / 2; p.scale.set(1, 0.8, 1); g.add(p);
    return g;
  },
  cone() {
    const M = this.mats(), g = new THREE.Group();
    g.add(this.mesh(new THREE.ConeGeometry(0.028, 0.1, 12).rotateX(Math.PI), M.tortilla, 0, -0.03, 0));
    g.add(this.mesh(new THREE.SphereGeometry(0.032, 12, 8), M.horchata, 0, 0.03, 0), this.mesh(new THREE.SphereGeometry(0.028, 12, 8), M.cocktail, 0, 0.068, 0));
    return g;
  },
  fruit() {
    const M = this.mats(), g = new THREE.Group();
    g.add(this.mesh(this.cyl(0.04, 0.03, 0.1, 14), M.glass, 0, 0, 0));
    for (let k = 0; k < 8; k++) g.add(this.mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), [M.juice, M.cheese, M.red][k % 3], ((k * 37) % 5 - 2) * 0.008, -0.03 + Math.floor(k / 3) * 0.022, ((k * 53) % 5 - 2) * 0.008));
    return g;
  },
  corn() {
    const M = this.mats(), g = new THREE.Group();
    const c = this.mesh(new THREE.CapsuleGeometry(0.022, 0.1, 4, 10), M.cheese); c.rotation.z = Math.PI / 2; g.add(c);
    const st = this.mesh(this.cyl(0.004, 0.004, 0.12, 5), M.napkin, -0.1, 0, 0); st.rotation.z = Math.PI / 2; g.add(st);
    return g;
  },
  hand(kind) {
    const f = { taco: 'taco', hotdog: 'hotdog', pastry: 'pastry', cone: 'cone', fruit: 'fruit', corn: 'corn' }[kind];
    if (f) return this[f]();
    if (kind && this.more[kind]) return this.more[kind].call(this);
    return this.burger();
  },
  // the home kitchen's (and the grocery shelves'): a slice of pizza, a burrito, a sandwich, a bag of chips, a cookie,
  // a donut, a slice of cake, an orange, a banana, some grapes
  more: {
    pizza() { const M = this.mats(), g = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-0.05, 0.13); sh.quadraticCurveTo(0, 0.145, 0.05, 0.13); sh.lineTo(0, 0); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); g.add(this.mesh(geo, M.cheese)); g.add(this.mesh(new THREE.BoxGeometry(0.1, 0.016, 0.018), M.bun, 0, 0.008, -0.13)); for (const [x, z] of [[0, -0.05], [-0.018, -0.09], [0.02, -0.095]]) g.add(this.mesh(this.cyl(0.012, 0.012, 0.004, 10), M.red, x, 0.014, z)); return g; },
    burrito() { const M = this.mats(), g = new THREE.Group(), m = this.mesh(this.cyl(0.032, 0.032, 0.17, 14), M.tortilla); m.rotation.z = Math.PI / 2; g.add(m); return g; },
    sandwich() { const M = this.mats(), g = new THREE.Group(); g.add(this.mesh(new THREE.BoxGeometry(0.1, 0.012, 0.1), M.bun, 0, 0, 0), this.mesh(new THREE.BoxGeometry(0.1, 0.014, 0.1), M.lettuce, 0, 0.012, 0), this.mesh(new THREE.BoxGeometry(0.098, 0.01, 0.098), M.chicken, 0, 0.024, 0), this.mesh(new THREE.BoxGeometry(0.1, 0.012, 0.1), M.bun, 0, 0.036, 0)); g.children.forEach(c => { c.rotation.y = Math.PI / 4; }); return g; },
    chips() { const M = this.mats(), g = new THREE.Group(); g.add(this.mesh(new THREE.BoxGeometry(0.12, 0.16, 0.05), M.red)); g.add(this.mesh(new THREE.BoxGeometry(0.08, 0.04, 0.051), M.cheese, 0, 0.02, 0)); return g; },
    cookie() { return this.mesh(this.cyl(0.035, 0.035, 0.01, 14), this.mats().pastry); },
    donut() { const M = this.mats(), g = new THREE.Group(), d = this.mesh(new THREE.TorusGeometry(0.035, 0.016, 8, 16), M.pastry); d.rotation.x = Math.PI / 2; g.add(d); const ic = this.mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 16, Math.PI * 2), M.red, 0, 0.008, 0); ic.rotation.x = Math.PI / 2; ic.scale.set(1, 1, 0.5); g.add(ic); return g; },
    slice() { const M = this.mats(), g = new THREE.Group(); g.add(this.mesh(new THREE.BoxGeometry(0.06, 0.06, 0.1), M.cream), this.mesh(new THREE.BoxGeometry(0.062, 0.012, 0.102), M.red, 0, 0.0, 0)); return g; },
    orange() { return this.mesh(new THREE.SphereGeometry(0.037, 14, 10), this.mats().cheese); },
    banana() { const M = this.mats(), pts = []; for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(new THREE.Vector3(0, Math.sin(t * Math.PI) * 0.03, -0.08 + t * 0.16)); } return this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.016, 8, false), M.cheese); },
    grapes() { const M = this.mats(), g = new THREE.Group(); for (let k = 0; k < 10; k++) g.add(this.mesh(new THREE.SphereGeometry(0.012, 8, 6), M.wine, (k % 3 - 1) * 0.014, -k * 0.006, ((k * 7) % 3 - 1) * 0.012)); return g; },
  },
  fork() {
    const M = this.mats(), g = new THREE.Group();
    g.add(this.mesh(new THREE.BoxGeometry(0.008, 0.004, 0.13), M.steel, 0, 0, -0.02));
    for (const x of [-0.008, 0, 0.008]) g.add(this.mesh(new THREE.BoxGeometry(0.002, 0.003, 0.035), M.steel, x, 0.002, 0.06));
    return g;
  },
  // what's on the plate: fries beside a burger, steak and greens, a bowl of noodles
  plate(meal) {
    const M = this.mats(), g = new THREE.Group();
    if (meal.dish && this.dishes[meal.dish]) { this.dishes[meal.dish].call(this, g, M); return g; }
    if (meal.bowl) {
      g.add(this.mesh(this.cyl(0.11, 0.06, 0.08, 20), M.china, 0, 0.04, 0));
      g.add(this.mesh(this.cyl(0.1, 0.1, 0.006, 20), M.broth, 0, 0.07, 0));
      for (let k = 0; k < 6; k++) { const a = k * 1.1; g.add(this.mesh(new THREE.TorusGeometry(0.04, 0.006, 4, 10), M.noodle, Math.cos(a) * 0.03, 0.074, Math.sin(a) * 0.03)).children; }
      g.children.slice(-6).forEach(m => { m.rotation.x = Math.PI / 2; });
      return g;
    }
    g.add(this.mesh(this.cyl(0.13, 0.11, 0.016, 24), M.china, 0, 0.008, 0));
    if (meal.side === 'fries') {
      g.add(this.mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), M.red, 0.06, 0.04, -0.03));
      for (let k = 0; k < 9; k++) { const f = this.mesh(new THREE.BoxGeometry(0.007, 0.06, 0.007), M.fries, 0.045 + (k % 3) * 0.013, 0.08, -0.04 + Math.floor(k / 3) * 0.012); f.rotation.z = (k % 2 ? 0.12 : -0.1); g.add(f); }
    }
    if (meal.fork && !meal.bowl) {
      const st = this.mesh(new THREE.BoxGeometry(0.1, 0.025, 0.07), M.steak, -0.02, 0.028, 0.01); st.rotation.y = 0.3; g.add(st);
      for (let k = 0; k < 5; k++) g.add(this.mesh(new THREE.SphereGeometry(0.018, 6, 4), M.greens, 0.05 + (k % 2) * 0.02, 0.026, -0.04 + k * 0.018));
    }
    return g;
  },
  // what the home kitchen makes, on the plate or in the bowl
  dishes: {
    _plate(g, M) { g.add(this.mesh(this.cyl(0.13, 0.11, 0.016, 24), M.china, 0, 0.008, 0)); },
    _bowl(g, M, fill) { g.add(this.mesh(this.cyl(0.1, 0.055, 0.075, 20), M.china, 0, 0.037, 0)); g.add(this.mesh(this.cyl(0.092, 0.092, 0.006, 20), fill, 0, 0.066, 0)); },
    steak(g, M) { this.dishes._plate.call(this, g, M); const st = this.mesh(new THREE.BoxGeometry(0.1, 0.025, 0.07), M.steak, -0.02, 0.028, 0.01); st.rotation.y = 0.3; g.add(st); g.add(this.mesh(new THREE.SphereGeometry(0.035, 12, 8), M.pastry, 0.055, 0.035, -0.03)); for (let k = 0; k < 4; k++) g.add(this.mesh(new THREE.SphereGeometry(0.016, 6, 4), M.greens, 0.05 + (k % 2) * 0.02, 0.026, 0.03 + k * 0.012)); },
    salmon(g, M) { this.dishes._plate.call(this, g, M); const s2 = this.mesh(new THREE.BoxGeometry(0.11, 0.025, 0.05), M.salmon, -0.01, 0.028, 0.02); s2.rotation.y = 0.4; g.add(s2); for (let k = 0; k < 7; k++) g.add(this.mesh(new THREE.SphereGeometry(0.02, 6, 4), M.lettuce, 0.04 + (k % 3) * 0.02, 0.026, -0.05 + Math.floor(k / 3) * 0.022)); },
    chicken(g, M) { this.dishes._plate.call(this, g, M); const h = this.mesh(new THREE.SphereGeometry(0.055, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.rice, 0.035, 0.016, -0.02); g.add(h); for (let k = 0; k < 4; k++) { const c = this.mesh(new THREE.BoxGeometry(0.06, 0.018, 0.022), M.chicken, -0.04, 0.026, -0.03 + k * 0.024); c.rotation.y = 0.2; g.add(c); } },
    spaghetti(g, M) { this.dishes._plate.call(this, g, M); const h = this.mesh(new THREE.SphereGeometry(0.07, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.noodle, 0, 0.016, 0); h.scale.y = 0.55; g.add(h); const s2 = this.mesh(new THREE.SphereGeometry(0.04, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.sauce, 0, 0.05, 0); s2.scale.y = 0.4; g.add(s2); },
    pancakes(g, M) { this.dishes._plate.call(this, g, M); for (let k = 0; k < 3; k++) g.add(this.mesh(this.cyl(0.06, 0.06, 0.012, 18), M.pastry, 0, 0.022 + k * 0.013, 0)); g.add(this.mesh(new THREE.BoxGeometry(0.022, 0.01, 0.022), M.cheese, 0, 0.062, 0)); },
    eggs(g, M) { this.dishes._plate.call(this, g, M); for (const [x, z] of [[-0.03, 0.01], [0.025, -0.02]]) { g.add(this.mesh(this.cyl(0.035, 0.035, 0.004, 14), M.egg, x, 0.018, z)); g.add(this.mesh(new THREE.SphereGeometry(0.013, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.yolk, x, 0.019, z)); } for (const z of [0.045, -0.06]) { const t = this.mesh(new THREE.BoxGeometry(0.065, 0.012, 0.045), M.bun, 0.05, 0.022, z); t.rotation.y = 0.3; g.add(t); } },
    lasagna(g, M) { this.dishes._plate.call(this, g, M); for (let k = 0; k < 4; k++) g.add(this.mesh(new THREE.BoxGeometry(0.08, 0.01, 0.06), k % 2 ? M.sauce : M.noodle, 0, 0.022 + k * 0.01, 0)); g.add(this.mesh(new THREE.BoxGeometry(0.082, 0.006, 0.062), M.cheese, 0, 0.064, 0)); },
    cereal(g, M) { this.dishes._bowl.call(this, g, M, M.milk); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.025 + (k % 4) * 0.015; const c = this.mesh(new THREE.TorusGeometry(0.008, 0.004, 4, 8), M.pastry, Math.cos(a) * r, 0.071, Math.sin(a) * r); c.rotation.x = Math.PI / 2; g.add(c); } },
    oatmeal(g, M) { this.dishes._bowl.call(this, g, M, M.cream); },
    ramen(g, M) { this.dishes._bowl.call(this, g, M, M.broth); for (let k = 0; k < 5; k++) { const n = this.mesh(new THREE.TorusGeometry(0.035, 0.005, 4, 10), M.noodle, Math.cos(k) * 0.02, 0.072, Math.sin(k) * 0.02); n.rotation.x = Math.PI / 2; g.add(n); } },
    soup(g, M) { this.dishes._bowl.call(this, g, M, M.sauce); },
    mac(g, M) { this.dishes._bowl.call(this, g, M, M.cheese); },
    icecream(g, M) { this.dishes._bowl.call(this, g, M, M.china); for (const [x, z] of [[-0.02, 0], [0.02, 0.01], [0, -0.02]]) g.add(this.mesh(new THREE.SphereGeometry(0.028, 12, 8), M.cream, x, 0.08, z)); },
    yogurt(g, M) { this.dishes._bowl.call(this, g, M, M.cream); g.add(this.mesh(new THREE.SphereGeometry(0.012, 8, 6), M.red, 0.01, 0.072, 0.01)); },
  },
  // a place set for someone else at a table: the plate (with its food on it), the drink beside it
  setting(kind, name) {
    const g = new THREE.Group(), R = Math.random;
    if (kind === 'cafe') {
      const c = this.glass('coffee'); c.position.set(R() < 0.5 ? 0.08 : -0.08, 0, 0); g.add(c);
      if (R() < 0.5) { const p = this.mesh(this.cyl(0.08, 0.07, 0.01, 18), this.mats().china, -c.position.x * 1.5, 0.005, 0.02); g.add(p); const f = this.pastry(); f.position.set(p.position.x, 0.04, 0.02); g.add(f); }
      return g;
    }
    if (kind === 'bar') { const b = this.glass(R() < 0.6 ? 'beer' : 'cocktail'); g.add(b); return g; }
    const mex = /TACO|BURRITO|PUPUSA|MEXICAN|TAQUERIA/.test(name || ''), asian = /THAI|PHO|SUSHI|RAMEN|NOODLE|DIM SUM|KOREAN/.test(name || '');
    const m = asian ? MEALS.bowl : mex ? MEALS.tacos : R() < 0.7 ? MEALS.burger : MEALS.plate;
    g.add(this.plate(m));
    if (m.hand) { const f = this.hand(m.hand); f.position.set(-0.03, 0.045, 0.01); f.rotation.y = R() * TAU; g.add(f); }
    const d = this.glass(m.drink || 'cola'); d.position.set(-0.22, 0, 0.06); g.add(d);
    return g;
  },
  // a drink: its base at the group's origin
  glass(kind) {
    const M = this.mats(), g = new THREE.Group();
    if (kind === 'coffee') {
      g.add(this.mesh(this.cyl(0.07, 0.065, 0.008, 18), M.china, 0, 0.004, 0));
      g.add(this.mesh(this.cyl(0.042, 0.032, 0.07, 16), M.china, 0, 0.043, 0));
      g.add(this.mesh(this.cyl(0.038, 0.038, 0.004, 16), M.coffee, 0, 0.074, 0));
      const hd = this.mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 10, Math.PI), M.china, 0.045, 0.045, 0); hd.rotation.z = -Math.PI / 2; g.add(hd);
      return g;
    }
    if (kind === 'beer') {
      g.add(this.mesh(this.cyl(0.036, 0.03, 0.15, 16), M.glass, 0, 0.075, 0));
      g.add(this.mesh(this.cyl(0.033, 0.028, 0.12, 16), M.beer, 0, 0.062, 0));
      g.add(this.mesh(this.cyl(0.035, 0.034, 0.025, 16), M.foam, 0, 0.134, 0));
      return g;
    }
    if (kind === 'cocktail') {
      g.add(this.mesh(this.cyl(0.004, 0.004, 0.08, 6), M.glass, 0, 0.04, 0));
      g.add(this.mesh(this.cyl(0.03, 0.03, 0.004, 14), M.glass, 0, 0.002, 0));
      g.add(this.mesh(new THREE.ConeGeometry(0.05, 0.06, 16, 1, true).rotateX(Math.PI), M.glass, 0, 0.11, 0));
      g.add(this.mesh(new THREE.ConeGeometry(0.042, 0.048, 16).rotateX(Math.PI), M.cocktail, 0, 0.108, 0));
      return g;
    }
    if (kind === 'wine' || kind === 'white') {
      g.add(this.mesh(this.cyl(0.004, 0.004, 0.09, 6), M.glass, 0, 0.045, 0));
      g.add(this.mesh(this.cyl(0.032, 0.032, 0.004, 14), M.glass, 0, 0.002, 0));
      g.add(this.mesh(new THREE.SphereGeometry(0.042, 16, 10, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), M.glass, 0, 0.13, 0));
      g.add(this.mesh(new THREE.SphereGeometry(0.038, 16, 8, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), M[kind], 0, 0.13, 0));
      return g;
    }
    const liquid = M[kind] || M.cola;
    g.add(this.mesh(this.cyl(0.036, 0.032, 0.13, 16), M.glass, 0, 0.065, 0));
    g.add(this.mesh(this.cyl(0.033, 0.03, 0.1, 16), liquid, 0, 0.052, 0));
    return g;
  },
};
// ---------- the seats ----------
// a seat: x, z (where the hips go), h (facing), y (the floor), pose, table ({ x, z, y } of the place in front, or null),
// stand (where you get up to), kind
const Seats = {
  // home: the sofa facing the TV, the dining chairs, the stools at the bar and the kitchen island, the loungers
  home() {
    if (this._home) return this._home;
    const FY = EST.floorY, Y = EST.y, L = [];
    for (const z of [-174.5, -172.5, -170.5]) L.push({ x: 230.35, z, h: -Math.PI / 2, y: FY + 0.06, pose: 'sofa', kind: 'sofa' });
    for (let k = 0; k < 5; k++) {
      const x = 268.6 + k * 2.2;
      L.push({ x, z: -171.36, h: 0, y: FY, pose: 'dine', kind: 'dining', table: { x, z: -170.66, y: FY + 0.78 } });
      L.push({ x, z: -166.64, h: Math.PI, y: FY, pose: 'dine', kind: 'dining', table: { x, z: -167.34, y: FY + 0.78 } });
    }
    for (let k = 0; k < 4; k++) { const x = 253.5 + k * 2.3; L.push({ x, z: -191.35, h: Math.PI, y: FY, pose: 'stool', kind: 'stool', table: { x, z: -191.95, y: FY + 1.15 } }); }
    for (const x of [273, 275, 277, 279, 281]) L.push({ x, z: -182.05, h: Math.PI, y: FY - 0.03, pose: 'stool', kind: 'stool', table: { x, z: -182.65, y: FY + 1.0 } });
    for (let k = 0; k < 6; k++) L.push({ x: EST.pool.x0 + 4 + k * 3.2, z: EST.pool.z0 - 3.35, h: 0, y: Y + 0.24, pose: 'recline', kind: 'lounger' });
    // upstairs: the cinema sofa (facing the screen on the west wall), the loungers and the hot tub on the roof
    const UY = EST.UY;
    for (const z of [-188.2, -186.4, -184.6, -182.8]) L.push({ x: 246.05, z, h: -Math.PI / 2, y: UY + 0.06, pose: 'sofa', kind: 'cinema' });
    for (let k = 0; k < 4; k++) L.push({ x: 222 + k * 3.4, z: -160.6, h: 0, y: UY + 0.24, pose: 'recline', kind: 'lounger' });
    const T = EST.tub;
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4, r = T.r - 0.42; L.push({ x: T.x + Math.sin(a) * r, z: T.z + Math.cos(a) * r, h: a + Math.PI, y: UY + 0.08, pose: 'tub', kind: 'tub' }); }
    return (this._home = L);
  },
  // the seats in a shop's room, in the world
  room(rec) {
    if (!rec || !rec.fit) return [];
    if (rec.seatsW) return rec.seatsW;
    const L = [];
    for (const sp of rec.fit.seats) {
      const [x, z] = rec.toW(sp.x - Math.sin(sp.h) * 0.06, sp.z - Math.cos(sp.h) * 0.06), h = sp.h + rec.th;
      // (sy: a high seat, a stool at the slot machines)
      const s = sp.sy ? { x, z, h, y: IN_F + sp.sy - 0.78, pose: 'stool', kind: 'stool', shop: rec.shop } : { x, z, h, y: IN_F, pose: sp.tbl ? 'dine' : 'bench', kind: 'chair', shop: rec.shop };
      if (sp.tbl) s.table = { x: x + Math.sin(h) * sp.tbl, z: z + Math.cos(h) * sp.tbl, y: IN_F + (sp.ty || 0.75) };
      L.push(s);
    }
    for (const sp of rec.fit.stools || []) {
      const [x, z] = rec.toW(sp.x, sp.z), h = sp.h + rec.th;
      L.push({ x, z, h, y: IN_F + (sp.y || 0.75) - 0.78, pose: 'stool', kind: 'stool', shop: rec.shop, table: sp.tbl ? { x: x + Math.sin(h) * sp.tbl, z: z + Math.cos(h) * sp.tbl, y: IN_F + (sp.ty || 1.05) } : null });
    }
    return (rec.seatsW = L);
  },
  // the bus benches: two places each
  benches(px, pz) {
    const L = [];
    if (!Peds.benches) Peds.benches = City.small.filter(s => s.kind === 'bench');
    for (const b of Peds.benches) {
      if (!b.alive || Math.abs(b.x - px) > 4 || Math.abs(b.z - pz) > 4) continue;
      const h = b.rot;
      for (const lx of [-0.45, 0.45]) { const lz = -0.06; L.push({ x: b.x + Math.cos(h) * lx + Math.sin(h) * lz, z: b.z - Math.sin(h) * lx + Math.cos(h) * lz, h, y: groundHeight(b.x, b.z), pose: 'bench', kind: 'bench', bench: b }); }
    }
    return L;
  },
  // the café tables out front
  terraces(px, pz) {
    const L = [];
    for (const T of CityLife.terraces || []) {
      if (Math.abs(T.x - px) > 4 || Math.abs(T.z - pz) > 4) continue;
      T.chairs.forEach((c, i) => {
        const x = c.x - Math.sin(c.h) * 0.06, z = c.z - Math.cos(c.h) * 0.06;
        L.push({ x, z, h: c.h, y: CURB, pose: 'dine', kind: 'terrace', terrace: T, ti: i, table: { x: T.x, z: T.z, y: CURB + 0.75 } });
      });
    }
    return L;
  },
  // nobody (else) in it
  free(s) {
    if (s.terrace && s.terrace.peds[s.ti] && !s.terrace.peds[s.ti].removed) return false;
    for (const p of Peds.list) if (!p.removed && !p.dead && Math.abs(p.x - s.x) < 0.5 && Math.abs(p.z - s.z) < 0.5) return false;
    return true;
  },
  all(px, pz) {
    let L = this.benches(px, pz).concat(this.terraces(px, pz));
    if (inEstate(px, pz)) L = L.concat(this.home());
    if (inResort(px, pz)) L = L.concat(ResortLife.sitSeats());
    if (typeof Hotel !== 'undefined' && inHotel(px, pz)) L = L.concat(Hotel.seats());
    if (typeof Marina !== 'undefined' && nearMarina(px, pz)) L = L.concat(Marina.seats());
    // (V69: a towel on the sand, wherever you are on Sandline beach)
    if (typeof Beachday !== 'undefined') L = L.concat(Beachday.towelSeat(px, pz));
    // (V73: the picnic tables at the food festival)
    if (typeof Fest !== 'undefined') L = L.concat(Fest.seats(px, pz));
    const ins = Interiors.inside, rec = ins && Interiors.built.get(ins.id);
    if (rec) L = L.concat(this.room(rec));
    return L;
  },
  // the nearest free seat within reach
  near(px, pz, r = 1.4, py) {
    let best = null, bd = r * r;
    for (const s of this.all(px, pz)) {
      if (py !== undefined && Math.abs(s.y - py) > 1.6) continue;
      const dd = d2(s.x, s.z, px, pz);
      if (dd < bd && this.free(s)) { bd = dd; best = s; }
    }
    return best;
  },
  // the nearest free seat at a table in a shop's room (somewhere to eat what you ordered)
  tableIn(rec, px, pz, want) {
    let best = null, bd = Infinity;
    for (const s of this.room(rec)) {
      if (!s.table || (want && s.pose !== want) || !this.free(s)) continue;
      const dd = d2(s.x, s.z, px, pz);
      if (dd < bd) { bd = dd; best = s; }
    }
    return best;
  },
  // where you stand when you get up: back from a table, otherwise a step forward
  standFrom(s) {
    const fx = Math.sin(s.h), fz = Math.cos(s.h), k = s.table ? -0.55 : (s.pose === 'recline' || s.pose === 'tan') ? 0.9 : s.pose === 'tub' ? -1.25 : 0.55;
    const c = [[fx * k, fz * k], [Math.cos(s.h) * 0.6, -Math.sin(s.h) * 0.6], [-Math.cos(s.h) * 0.6, Math.sin(s.h) * 0.6], [-fx * k, -fz * k]];
    for (const [dx, dz] of c) if (pointFree(s.x + dx, s.z + dz, 0.25, s.y)) return { x: s.x + dx, z: s.z + dz, h: s.h, y: s.y };
    return { x: s.x + c[0][0], z: s.z + c[0][1], h: s.h, y: s.y };
  },
};
// ---------- sitting, eating and drinking ----------
const _mv = new THREE.Vector3(), _mv2 = new THREE.Vector3(), _mq = new THREE.Quaternion();
const Meals = {
  props: [], seat: null,
  // what to sit in: for the prompt
  spot() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot' || P.raised || Game.over || Police.heatLevel > 0) return null;
    return Seats.near(P.x, P.z, 1.4, P.y);
  },
  prompt(key) {
    const s = this.spot();
    if (!s) return null;
    return `${key('E')} ${s.kind === 'lounger' || s.kind === 'towel' ? (Time.night > 0.5 ? 'Lie down' : Weather.rain > 0.2 || Weather.cloud > 0.7 ? 'Lie down' : 'Lie in the sun') : s.kind === 'stool' ? 'Take a stool' : s.kind === 'tub' ? 'Get in the hot tub' : 'Sit down'}`;
  },
  interact() {
    const s = this.spot();
    if (!s) return false;
    const nv = Vehicles.nearestEnterable(Player.x, Player.z, 2.2);
    if (nv) return false;
    this.sit(s);
    return true;
  },
  playerAt(x, z) { const s = this.seat; return !!(s && Acts.cur && Math.abs(s.x - x) < 0.6 && Math.abs(s.z - z) < 0.6); },
  // the pose for a seat, held while you sit there (leaning in over the table while you eat)
  sitPose(a, s, eating) {
    a.over = s.pose === 'tan' ? POSES.tan : s.pose === 'recline' ? POSES.recline : s.pose === 'sofa' ? POSES.sofa : s.pose === 'stool' ? POSES.stool : s.pose === 'tub' ? POSES.tub : s.pose === 'dine' && eating ? POSES.dine : POSES.bench;
    a.overW = 1;
  },
  sitStep(s, label) {
    // (in the cinema, and at a slot machine: from behind, over the shoulder, at the screen)
    // (and in the stands at the stadium: over the shoulder, down at the pitch)
    const behind = s.kind === 'cinema' || s.kind === 'slot' || s.kind === 'stadium', stand = s.kind === 'stadium';
    return {
      label, dur: Infinity, x: s.x, z: s.z, h: s.h, y: s.y, ease: 0.55, view: stand ? { dist: 3.8, ty: 1.75, side: 0.55 } : behind ? { dist: s.kind === 'slot' ? 2.2 : 3.2, ty: 1.15, side: 0.35 } : { dist: 3.1, ty: (s.pose === 'recline' || s.pose === 'tan') ? 0.75 : 1.1 },
      cam: stand ? s.h + Math.PI - 0.22 : behind ? s.h + Math.PI - 0.4 : (s.pose === 'recline' || s.pose === 'tan') ? s.h + 0.9 : s.pose === 'stool' ? s.h + 1.4 : s.h + 0.7, pitch: stand ? 0.36 : behind ? 0.1 : (s.pose === 'recline' || s.pose === 'tan') ? 0.32 : 0.2,
      drive: a => { this.sitPose(a, s, false); return 0; },
      prompt: key => `${key('E')} ${(s.pose === 'recline' || s.pose === 'tan') ? 'Get up' : s.pose === 'tub' ? 'Get out' : 'Stand up'}`,
    };
  },
  // sit down where you are: E gets you up again
  sit(s) {
    this.seat = s;
    // (V69: on the sand, your towel under you while you're down)
    const towel = s.kind === 'towel' && typeof Beachday !== 'undefined';
    if (towel) Beachday.showTowel(s);
    Acts.start({ name: 'Sitting', smooth: true, steps: [this.sitStep(s, 'Sitting')], end: Seats.standFrom(s), cancel: () => { if (towel) Beachday.hideTowel(); this.clear(); }, done: () => { if (towel) Beachday.hideTowel(); this.seat = null; } });
  },
  // ---------- a meal at a table (or a drink at the bar) ----------
  // s: the seat; m: what's served (MEALS); cutIn: you carry it over to the table (the screen dips while you do)
  dine(s, m, cutIn) {
    this.seat = s;
    const eat = {
      label: m.hand || m.fork ? 'Eating' : 'Drinking', dur: m.hand || m.fork ? 15 : 11, x: s.x, z: s.z, h: s.h, y: s.y, ease: 0.55, skipTo: 1,
      view: { dist: 2.4, ty: 1.05, side: 0.2 }, cam: s.pose === 'stool' ? s.h + 1.35 : s.h + 0.75, pitch: 0.22,
      enter: A => this.lay(s, m, A),
      drive: (a, dt, A) => { this.sitPose(a, s, true); a.gripW = 1; a.face = A.face || null; return 0; },
      ik: (rig, A) => this.meal(rig, A, s, m),
      done: () => this.eaten(m),
      leave: () => this.clear(),
      prompt: key => `${key('E')} Finish ${m.hand || m.fork ? 'eating' : 'your drink'}`,
    };
    Acts.start({ name: 'Meal', smooth: true, cutIn, steps: [eat, this.sitStep(s, 'Sitting')], end: Seats.standFrom(s), cancel: () => this.clear(), done: () => { this.seat = null; } });
  },
  // something eaten on the spot, standing (from a cart, at a counter with no table free)
  standEat(m) {
    const P = Player, s = { x: P.x, z: P.z, h: P.h, y: P.y, pose: 'stand' };
    this.seat = null;
    const eat = {
      label: 'Eating', dur: m.hand ? 9 : 7, x: s.x, z: s.z, h: s.h, y: s.y, ease: 0.3, view: { dist: 2.6, ty: 1.45, side: 0.25 }, cam: s.h + 0.9, pitch: 0.14,
      enter: A => this.lay(s, m, A),
      drive: (a, dt, A) => { a.gripW = 1; a.face = A.face || null; return 0; },
      ik: (rig, A) => this.meal(rig, A, s, m),
      done: () => this.eaten(m),
      leave: () => this.clear(),
      prompt: key => `${key('E')} Finish ${m.hand ? 'eating' : 'your drink'}`,
    };
    Acts.start({ name: 'Meal', smooth: true, steps: [eat], end: { x: s.x, z: s.z, h: s.h, y: s.y }, cancel: () => this.clear() });
  },
  eaten(m) {
    const P = Player;
    // (going out with a chef: you eat better)
    P.health = Math.min(P.maxHealth, P.health + m.heal * (Perks.has('food') ? 2 : 1));
    // (now and then a drip down the front)
    Laundry.spill(m.tipsy ? 0.1 : 0.22);
    if (m.tipsy) P.tipsy = Math.min(1, (P.tipsy || 0) + m.tipsy);
    HUD.toast(`${P.tipsy > 0.9 && m.tipsy ? 'Maybe that one was a mistake.' : m.text}  +${m.heal} health`);
    Game.stat && Game.stat('meals');
    // (V128: and it goes on you)
    Physique.ate(m === MEALS.burger ? 'burger' : m === MEALS.tacos ? 'tacos' : m === MEALS.bowl ? 'bowl' : m === MEALS.coffee ? 'coffee' : m.tipsy ? 'drink' : 'plate');
  },
  // the table laid: the plate in front, the drink to the right; what's held is picked up from them
  lay(s, m, A) {
    this.clear();
    const fx = Math.sin(s.h), fz = Math.cos(s.h), rx = -Math.cos(s.h), rz = Math.sin(s.h);
    const T = s.table;
    A.held = null; A.cup = null; A.plate = null; A.bites = 0; A.sips = 0; A.face = null;
    // the place setting: on the table, just in front of you
    if (T) {
      // (a hand's width in from the near edge of the table, or of the counter in front of a stool)
      const dist = Math.hypot(T.x - s.x, T.z - s.z), d = s.pose === 'stool' ? clamp(dist - 0.07, 0.35, 0.6) : clamp(dist - 0.17, 0.33, 0.48);
      A.px = s.x + fx * d; A.pz = s.z + fz * d; A.py = T.y;
    }
    if (T && (m.hand || m.fork)) {
      const pl = MealProps.plate(m); pl.position.set(A.px, A.py, A.pz); pl.rotation.y = s.h; scene.add(pl); this.props.push(pl); A.plate = pl;
    }
    if (m.hand) { A.held = MealProps.hand(m.hand); scene.add(A.held); this.props.push(A.held); }
    if (m.fork) { A.fork = MealProps.fork(); scene.add(A.fork); this.props.push(A.fork); }
    if (m.drink) {
      A.cup = MealProps.glass(m.drink); scene.add(A.cup); this.props.push(A.cup);
      A.cupHome = T ? { x: A.px + rx * (m.hand || m.fork ? 0.24 : 0.04) + fx * 0.06, y: A.py, z: A.pz + rz * (m.hand || m.fork ? 0.24 : 0.04) + fz * 0.06 } : null;
      if (A.cupHome) A.cup.position.set(A.cupHome.x, A.cupHome.y, A.cupHome.z);
    }
  },
  clear() { for (const o of this.props) { scene.remove(o); o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); } this.props = []; },
  // the meal itself: the right hand brings the food (or the fork) up for a bite, the left takes a sip now and then;
  // only a drink: the glass up for a sip and down again. Everything moves on IK from the pose the seat gives.
  meal(rig, A, s, m) {
    const W = rig.w, t = A.t, P = Player;
    const fx = Math.sin(P.h), fz = Math.cos(P.h), lx = Math.cos(P.h), lz = -Math.sin(P.h);
    const mouth = _mv.set(0, 0.075, 0.1).applyMatrix4(W[2]);
    const J = rig.pts, shY = (J[J_SHL * 3 + 1] + J[J_SHR * 3 + 1]) / 2, shX = (J[J_SHL * 3] + J[J_SHR * 3]) / 2, shZ = (J[J_SHL * 3 + 2] + J[J_SHR * 3 + 2]) / 2;
    // where the hands rest: on the table by the plate, or (standing) in front of the chest
    const T = !!s.table;
    const restY = T ? A.py + 0.07 : shY - 0.28, restX = T ? A.px : shX + fx * 0.3, restZ = T ? A.pz : shZ + fz * 0.3;
    const R = [restX - lx * 0.09, restY, restZ - lz * 0.09], Lr = [restX + lx * 0.16 - fx * 0.04, restY - (T ? 0.04 : 0), restZ + lz * 0.16 - fz * 0.04];
    const M = [mouth.x + fx * 0.04, mouth.y - 0.025, mouth.z + fz * 0.04];
    const ease = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
    let rh = R, lh = Lr, bite = 0, sip = 0, tilt = 0, chew = 0;
    const food = !!(m.hand || m.fork);
    if (food) {
      // a bite every 4.2 s; every other one, a sip in between (left hand)
      const u = (t - 0.4) % 4.2, cyc = Math.floor((t - 0.4) / 4.2);
      if (t < 0.4) rh = ease(R, R, 1);
      else if (u < 0.55) rh = ease(R, M, smooth01(u / 0.55));
      else if (u < 1.0) { rh = M; bite = Math.sin((u - 0.55) / 0.45 * Math.PI); }
      else if (u < 1.5) rh = ease(M, R, smooth01((u - 1.0) / 0.5));
      if (u >= 1.0 && u < 2.6) chew = 1;
      if (u >= 0.6 && A.lastBite !== cyc && t > 0.4) { A.lastBite = cyc; A.bites++; this.munch(P.x, P.z); }
      if (m.drink && cyc % 2 === 1 && u > 2.4 && A.cupHome) {
        const v = u - 2.4, cup = [A.cupHome.x, A.cupHome.y + 0.06, A.cupHome.z];
        if (v < 0.4) lh = ease(Lr, cup, smooth01(v / 0.4));
        else if (v < 0.85) lh = ease(cup, M, smooth01((v - 0.4) / 0.45));
        else if (v < 1.25) { lh = M; sip = 1; tilt = smooth01((v - 0.85) / 0.15) * (1 - smooth01((v - 1.15) / 0.1)); if (A.lastSip !== cyc) { A.lastSip = cyc; this.gulp(P.x, P.z); } }
        else if (v < 1.6) lh = ease(M, cup, smooth01((v - 1.25) / 0.35));
        else lh = ease(cup, Lr, smooth01((v - 1.6) / 0.2));
        A.lHold = v > 0.4 && v < 1.6;
      } else A.lHold = false;
    } else {
      // only a drink: the glass on the table (or held at the chest), up for a sip every 3.6 s
      const home = A.cupHome ? [A.cupHome.x, A.cupHome.y + 0.06, A.cupHome.z] : [restX - lx * 0.05, restY + 0.06, restZ - lz * 0.05];
      const u = (t - 0.3) % 3.6;
      if (t < 0.3) rh = home;
      else if (u < 0.5) rh = ease(home, M, smooth01(u / 0.5));
      else if (u < 1.3) { rh = M; sip = 1; tilt = smooth01((u - 0.5) / 0.2) * (1 - smooth01((u - 1.1) / 0.2)); if (A.lastSip !== Math.floor((t - 0.3) / 3.6)) { A.lastSip = Math.floor((t - 0.3) / 3.6); this.gulp(P.x, P.z); } }
      else if (u < 1.8) rh = ease(M, home, smooth01((u - 1.3) / 0.5));
      else rh = home;
      A.rHold = true;
    }
    // the elbows down and out to the sides
    rig.armIK(1, rh[0], rh[1], rh[2], -lx * 0.55, -0.8, -lz * 0.55);
    rig.armIK(0, lh[0], lh[1], lh[2], lx * 0.55, -0.8, lz * 0.55);
    rig.updatePoints();
    // the face: the mouth open for a bite, chewing after, lips on the glass for a sip
    A.face = [0.15, Math.max(bite * 0.4, chew * (0.05 + 0.1 * Math.abs(Math.sin(t * 9))), sip * 0.08), 0];
    // the props follow the hands: food in the right (smaller after every bite), the drink in whichever hand has it
    const fist = rig.fist;
    if (A.held) {
      const k = Math.max(0.3, 1 - A.bites * 0.2);
      A.held.position.set(fist[1].x - lx * 0.01, fist[1].y + 0.015, fist[1].z - lz * 0.01);
      A.held.rotation.set(0, P.h + Math.PI / 2, 0); A.held.scale.setScalar(k);
    }
    if (A.fork) {
      A.fork.position.copy(fist[1]); A.fork.position.y += 0.01;
      // pointed from the hand toward the mouth when it's up, toward the plate when it's down
      const toward = rh === R || A.t < 0.4 ? _mv2.set(A.px || restX, (A.py || restY) + 0.02, A.pz || restZ) : _mv2.copy(mouth);
      A.fork.lookAt(toward);
    }
    if (A.cup) {
      const inR = !food, holdL = food && A.lHold, hand = inR ? fist[1] : holdL ? fist[0] : null;
      if (hand) {
        A.cup.position.set(hand.x, hand.y - 0.06, hand.z);
        // tipped toward the mouth for a sip
        _mq.setFromAxisAngle(_mv2.set(inR ? lx : -lx, 0, inR ? lz : -lz), (inR ? -1 : 1) * tilt * 0.9);
        A.cup.quaternion.copy(_mq);
        A.cup.position.addScaledVector(_mv2.set(fx, 0, fz), -tilt * 0.03);
      } else if (A.cupHome) { A.cup.position.set(A.cupHome.x, A.cupHome.y, A.cupHome.z); A.cup.quaternion.identity(); }
    }
  },
  // the sounds of it: a bite, a swallow
  munch(x, z) { if (Audio.ctx && Audio.ready) { const t = Audio.ctx.currentTime; Audio.noise(t, 0.09, 0.05, 'bandpass', 1400, 1.2); Audio.noise(t + 0.12, 0.08, 0.03, 'lowpass', 700, 0.8); } },
  gulp(x, z) { if (Audio.ctx && Audio.ready) { const t = Audio.ctx.currentTime; Audio.tone && Audio.tone(t, 180, 0.09, 0.05, 'sine', null, 0.01, 120); } },
  // ---------- ordering ----------
  // at a counter inside (restaurant, café, bar): pay, then take it to a free table (a drink: a stool at the bar
  // first), or have it standing at the counter if every seat is taken
  order(sp, rec, key, price) {
    const m = MEALS[key];
    // (your own place: on the house)
    if (rec && typeof Biz !== 'undefined' && Biz.mine(rec.shop)) price = 0;
    if (!m || Acts.cur || !payOr(price)) return;
    const P = Player;
    let s = null;
    if (rec) s = key === 'drink' ? Seats.tableIn(rec, P.x, P.z, 'stool') || Seats.tableIn(rec, P.x, P.z, 'dine') : Seats.tableIn(rec, P.x, P.z, 'dine') || Seats.tableIn(rec, P.x, P.z, 'stool');
    if (s) this.dine(s, m, d2(s.x, s.z, P.x, P.z) > 2.2 * 2.2);
    else this.standEat(m);
  },
  // at home: a meal at the dining table, a drink at the bar (on a stool if one's free)
  homeMeal() {
    const P = Player;
    let best = null, bd = Infinity;
    for (const s of Seats.home()) if (s.kind === 'dining' && Seats.free(s)) { const dd = d2(s.x, s.z, P.x, P.z); if (dd < bd) { bd = dd; best = s; } }
    if (best) this.dine(best, MEALS.plate, true); else this.standEat(MEALS.burger);
  },
  homeDrink() {
    const P = Player;
    let best = null, bd = 3.5 * 3.5;
    for (const s of Seats.home()) if (s.kind === 'stool' && s.table && s.table.y > EST.floorY + 1.1 && Seats.free(s)) { const dd = d2(s.x, s.z, P.x, P.z); if (dd < bd) { bd = dd; best = s; } }
    if (best) this.dine(best, MEALS.cocktail, false); else this.standEat(MEALS.cocktail);
  },
  // a food cart: eaten on the spot (CART_FOOD order: hot dog, tacos, ice cream, coffee, fruit, elote)
  cartMeal(ki, heal, text) {
    const hand = ['hotdog', 'taco', 'cone', null, 'fruit', 'corn'][ki] || 'hotdog';
    this.standEat(hand ? { hand, heal, text } : { drink: 'coffee', heal, text });
  },
};
