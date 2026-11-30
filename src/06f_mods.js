// ============================================================
// Car mods: everything the tuning garages can do to a car, done to the car itself.
// A car's mods are a plain object (v.mods) that saves with an owned car. Mods.apply(v, mods) rebuilds the lot:
// paint (finishes from gloss to chameleon and chrome), stripes and liveries, body kit parts built to each body's
// own curves (so a splitter follows the nose and a flare follows the arch), rims and tyres, lights and underglow,
// window tint, plates, stance and hydraulics, and the performance work (a per-car copy of the type's numbers).
// All the parts are original designs.
// ============================================================

// ---------- the catalog ----------
const MOD_COLORS = [
  ['Arctic White', '#f2f2ee'], ['Pearl White', '#e9e4d6'], ['Bone', '#d9d1bc'], ['Silver', '#c2c6cb'], ['Titanium', '#979da4'], ['Gunmetal', '#4b5157'], ['Graphite', '#2c3034'], ['Onyx Black', '#0c0d0f'],
  ['Racing Red', '#c4121b'], ['Candy Apple', '#9a0a16'], ['Burgundy', '#560b17'], ['Coral', '#ee5846'], ['Sunset Orange', '#f06810'], ['Burnt Orange', '#b24812'], ['Copper', '#ad5e38'], ['Bronze', '#86582e'],
  ['Taxi Yellow', '#f2c21c'], ['Lemon', '#e4dc2e'], ['Gold', '#c49c3c'], ['Champagne', '#d4c49c'], ['Sand', '#c4ac84'], ['Desert Tan', '#a48656'], ['Mocha', '#583826'], ['Army Olive', '#4b5232'],
  ['Lime', '#78cc2c'], ['Mint', '#8cd4b4'], ['Emerald', '#0c7848'], ['Racing Green', '#113a23'], ['Teal', '#0c7a82'], ['Petrol', '#184858'], ['Sky Blue', '#58ade4'], ['Ice Blue', '#a6cee6'],
  ['Bay Blue', '#2c5af8'], ['Royal Blue', '#18389c'], ['Midnight', '#0f1938'], ['Slate', '#58626e'], ['Violet', '#6828b4'], ['Lavender', '#b49ede'], ['Plum', '#481846'], ['Magenta', '#c4166c'],
  ['Hot Pink', '#ee4898'], ['Rose', '#e49eae'], ['Concrete', '#888a86'], ['Storm Grey', '#6a7076'], ['Electric Purple', '#8a3cf0'], ['Acid Green', '#a4f018'], ['Ultra Orange', '#ff7a00'], ['Chartreuse', '#c8e81c'],
];
const MOD_FINISH = [
  { id: 'stock', name: 'Factory', price: 0, desc: 'The paint it left the factory with' },
  { id: 'gloss', name: 'Gloss', price: 700, desc: 'Solid colour under a deep clear coat' },
  { id: 'metallic', name: 'Metallic', price: 900, desc: 'Fine metal flake that catches the light' },
  { id: 'pearl', name: 'Pearlescent', price: 1600, desc: 'A second colour shimmers through at an angle (the pearl colour)' },
  { id: 'candy', name: 'Candy', price: 1900, desc: 'Deep, wet-looking colour laid over a silver base' },
  { id: 'flake', name: 'Metal flake', price: 2400, desc: 'Big flakes under the clear: it glitters in the sun' },
  { id: 'satin', name: 'Satin', price: 1300, desc: 'A soft sheen, halfway to matte' },
  { id: 'matte', name: 'Matte', price: 1400, desc: 'Flat, no shine at all' },
  { id: 'chameleon', name: 'Chameleon', price: 3800, desc: 'Shifts from your colour to the pearl colour as you walk round it' },
  { id: 'chrome', name: 'Chrome', price: 6500, desc: 'A mirror-finish wrap, tinted with your colour' },
];
const MOD_LIVERY = [
  { id: 'none', name: 'None', price: 0, desc: 'Clean paint' },
  { id: 'twin', name: 'Twin racing stripes', price: 850, desc: 'Two stripes nose to tail in the second colour' },
  { id: 'wide', name: 'Wide centre stripe', price: 750, desc: 'One broad stripe over the hood, roof and boot' },
  { id: 'offset', name: 'Offset stripe', price: 750, desc: 'A pair of stripes off to the driver\'s side' },
  { id: 'shoulder', name: 'Shoulder stripes', price: 650, desc: 'A bold line along both flanks' },
  { id: 'rocker', name: 'Rocker stripes', price: 600, desc: 'A low stripe along the sills' },
  { id: 'pin', name: 'Pinstripes', price: 500, desc: 'Fine double pinstripes along the shoulders' },
  { id: 'roof', name: 'Two-tone roof', price: 950, desc: 'The roof in the second colour' },
  { id: 'lower', name: 'Two-tone lower', price: 950, desc: 'Everything below the waist in the second colour' },
  { id: 'number', name: 'Race number', price: 700, desc: 'A number roundel on each door' },
  { id: 'checker', name: 'Checker band', price: 900, desc: 'A checkered band over the hood and down the flanks' },
  { id: 'flames', name: 'Flames', price: 1600, desc: 'Hand-drawn flames licking back from the nose' },
];
const MOD_RIMS = [
  { id: 'stock', name: 'Stock wheels', price: 0 },
  { id: 'sport', name: 'Twin Five', price: 900, desc: 'Five pairs of slim spokes' },
  { id: 'lux', name: 'Ten Spoke', price: 900, desc: 'Ten straight spokes, a grand tourer classic' },
  { id: 'split', name: 'Split Five', price: 1200, desc: 'Five forked spokes' },
  { id: 'mono', name: 'Monoblock', price: 1500, desc: 'Six heavy forged spokes' },
  { id: 'mesh', name: 'Crossweave', price: 1600, desc: 'A lattice of fine crossing spokes' },
  { id: 'blade', name: 'Blade', price: 1700, desc: 'Ten curved, directional blades' },
  { id: 'star', name: 'Seven Star', price: 1300, desc: 'Seven V-shaped spokes' },
  { id: 'turbine', name: 'Turbine', price: 1400, desc: 'Three rings of turbine fins' },
  { id: 'aero', name: 'Aero Disc', price: 1100, desc: 'A flat cover with cooling slots' },
  { id: 'dish', name: 'Deep Dish', price: 1300, desc: 'A deep polished lip round short spokes' },
  { id: 'wire', name: 'Wire Spoke', price: 1800, desc: 'Laced wire spokes and a knock-off spinner' },
  { id: 'slot', name: 'Slot Mag', price: 1000, desc: 'Old-school solid face with five slots' },
  { id: 'steel', name: 'Steelies', price: 300, desc: 'Plain pressed steel' },
  { id: 'beadlock', name: 'Beadlock', price: 1200, desc: 'A bolted outer ring, built for the dirt' },
];
const MOD_RIMCOL = [
  ['Silver', '#c9cdd2'], ['Chrome', '#f2f5f8'], ['Gunmetal', '#4a4e54'], ['Gloss Black', '#141517'], ['Satin Black', '#2a2b2e'], ['White', '#e8e8e4'],
  ['Gold', '#c8a040'], ['Bronze', '#8a5a30'], ['Copper', '#b0603a'], ['Red', '#c8141c'], ['Bay Blue', '#2f5dff'], ['Lime', '#7cd030'], ['Body colour', 'body'],
];
const MOD_TYRES = [
  { id: 'std', name: 'Stock tyres', price: 0, desc: 'Ordinary road tyres' },
  { id: 'low', name: 'Low profile', price: 650, desc: 'Thin sidewalls round bigger-looking rims, a little sharper' },
  { id: 'white', name: 'Whitewalls', price: 800, desc: 'A white band on the sidewall, very old school' },
  { id: 'offroad', name: 'All-terrain', price: 900, desc: 'Chunky tread: grips on dirt and grass, a touch less on the road' },
];
const MOD_SMOKE = [['White', null], ['Black', '#141414'], ['Red', '#e8201c'], ['Orange', '#ff7a10'], ['Yellow', '#f8d820'], ['Green', '#38e048'], ['Blue', '#2c6cff'], ['Purple', '#9a3cf0'], ['Pink', '#ff4aa8']];
const MOD_NEON = [['Off', null], ['Red', '#ff2020'], ['Orange', '#ff7a10'], ['Yellow', '#ffe030'], ['Green', '#30ff50'], ['Cyan', '#20f0ff'], ['Blue', '#2050ff'], ['Purple', '#a030ff'], ['Pink', '#ff38b0'], ['White', '#f4f4ff']];
const MOD_HEAD = [
  { id: 'stock', name: 'Halogen', price: 0, desc: 'Warm and yellowish', col: [1, 0.97, 0.9] },
  { id: 'xenon', name: 'Xenon', price: 600, desc: 'Cold, bright blue-white', col: [0.86, 0.94, 1.18] },
  { id: 'yellow', name: 'Yellow', price: 450, desc: 'Golden yellow, like an old rally car', col: [1.15, 0.86, 0.32] },
  { id: 'ice', name: 'Ice blue', price: 650, desc: 'A pale blue glow', col: [0.62, 0.86, 1.25] },
];
const MOD_TINT = [
  { id: 0, name: 'Stock glass', price: 0 }, { id: 1, name: 'Light smoke', price: 200 }, { id: 2, name: 'Dark smoke', price: 350 }, { id: 3, name: 'Limo black', price: 500 },
];
const MOD_PLATE = [
  { id: 'stock', name: 'Plain', price: 0, desc: 'The plates it came with' },
  { id: 'city', name: 'Cobalt Bay', price: 150, desc: 'White, blue lettering, the city\'s name in red' },
  { id: 'classic', name: 'Classic', price: 250, desc: 'Gold letters on black' },
  { id: 'sunset', name: 'Sunset', price: 300, desc: 'An orange-to-violet sky behind the letters' },
  { id: 'race', name: 'Race', price: 250, desc: 'Bold black on white with a checker edge' },
  { id: 'black', name: 'Blackout', price: 300, desc: 'Dark grey on black' },
];
const MOD_HORN = [
  { id: 'stock', name: 'Stock horn', price: 0, f: [349, 440], wave: 'square' },
  { id: 'deep', name: 'Deep', price: 300, f: [220, 277], wave: 'sawtooth' },
  { id: 'truck', name: 'Truck air horn', price: 650, f: [155, 196], wave: 'sawtooth' },
  { id: 'twin', name: 'High twin-tone', price: 300, f: [523, 659], wave: 'square' },
  { id: 'chirp', name: 'Sport chirp', price: 350, f: [622, 784], wave: 'triangle' },
  { id: 'melody', name: 'Melody', price: 900, f: [392, 494], wave: 'square', tune: [392, 523, 659, 784, 659, 784] },
];
const MOD_STANCE = [
  { id: 0, name: 'Stock ride height', price: 0, dy: 0, camber: 0 },
  { id: 1, name: 'Sport springs (-3 cm)', price: 600, dy: -0.03, camber: 0 },
  { id: 2, name: 'Lowered (-6 cm)', price: 1100, dy: -0.06, camber: 0.02 },
  { id: 3, name: 'Slammed (-9 cm, camber)', price: 1800, dy: -0.09, camber: 0.07 },
  { id: 4, name: 'Lift kit (+8 cm)', price: 1600, dy: 0.08, camber: 0, tyre: 1.08 },
  { id: 5, name: 'Monster lift (+15 cm)', price: 3200, dy: 0.15, camber: 0, tyre: 1.2 },
];
const MOD_PERF = {
  engine: { name: 'Engine', tiers: [['Stock', 0], ['Street tune', 2000], ['Sport tune', 4500], ['Race build', 8500]], desc: ['Factory power', '+6% power', '+12% power', '+18% power, and a turbo whistle'] },
  trans: { name: 'Transmission', tiers: [['Stock', 0], ['Street', 2400], ['Race', 5200]], desc: ['Factory gearbox', 'Quicker shifts, shorter gearing', 'Shifts in a blink, short gearing'] },
  brakes: { name: 'Brakes', tiers: [['Stock', 0], ['Street', 1200], ['Sport', 2600], ['Race', 4600]], desc: ['Factory brakes', 'Stop 8% shorter', 'Stop 16% shorter', 'Stop 26% shorter'] },
  susp: { name: 'Suspension tune', tiers: [['Comfort', 0], ['Sport', 1600], ['Race', 3600]], desc: ['Soft and comfortable', 'Less roll, sharper turn-in', 'Flat and hungry for corners'] },
  armor: { name: 'Armor', tiers: [['None', 0], ['Light plating', 2500], ['Medium plating', 5000], ['Heavy plating', 9000]], desc: ['No armor', 'Takes 20% less damage', 'Takes 35% less damage', 'Takes 50% less damage'] },
};
// body kit slots: the options each body can wear (ok: does it fit this car?)
const MOD_BODY = {
  spoiler: { name: 'Spoiler', opts: [
    { id: 'stock', name: 'No spoiler', price: 0 },
    { id: 'lip', name: 'Ducktail lip', price: 650, ok: S => S.trunk },
    { id: 'roof', name: 'Roof spoiler', price: 700, ok: S => S.hatch },
    { id: 'mid', name: 'Pedestal wing', price: 1400, ok: S => S.trunk },
    { id: 'gt', name: 'GT wing', price: 2600, ok: S => S.trunk },
    { id: 'swan', name: 'Swan-neck wing', price: 3200, ok: S => S.trunk },
  ] },
  front: { name: 'Front bumper', opts: [
    { id: 'stock', name: 'Stock', price: 0 },
    { id: 'splitter', name: 'Splitter', price: 900, desc: 'A low blade along the nose' },
    { id: 'canards', name: 'Splitter and canards', price: 1500, desc: 'Plus little fins on the corners' },
    { id: 'chrome', name: 'Chrome blade', price: 1100, desc: 'A polished chrome bumper strip, front and back' },
    { id: 'bullbar', name: 'Bull bar', price: 1300, desc: 'A steel push bar', ok: S => !S.low },
  ] },
  skirts: { name: 'Side skirts', opts: [
    { id: 'stock', name: 'Stock', price: 0 },
    { id: 'body', name: 'Painted skirts', price: 800 },
    { id: 'carbon', name: 'Carbon skirts', price: 1500 },
  ] },
  rear: { name: 'Rear diffuser', opts: [
    { id: 'stock', name: 'Stock', price: 0 },
    { id: 'diff', name: 'Diffuser', price: 900 },
    { id: 'race', name: 'Race diffuser', price: 1700 },
  ] },
  fenders: { name: 'Fenders', opts: [
    { id: 'stock', name: 'Stock', price: 0 },
    { id: 'flares', name: 'Bolt-on flares', price: 1400, desc: 'Arches that stand out, wheels pushed out to fill them' },
    { id: 'wide', name: 'Widebody', price: 3800, desc: 'Big arches, wider track' },
  ] },
  hood: { name: 'Hood', opts: [
    { id: 'stock', name: 'Stock', price: 0 },
    { id: 'scoop', name: 'Hood scoop', price: 900, ok: S => !S.mid },
    { id: 'vents', name: 'Vented hood', price: 1100 },
    { id: 'carbon', name: 'Carbon hood', price: 2200 },
  ] },
  roof: { name: 'Roof', opts: [
    { id: 'stock', name: 'Stock', price: 0 },
    { id: 'carbon', name: 'Carbon roof', price: 1900 },
    { id: 'scoop', name: 'Roof scoop', price: 1000 },
    { id: 'rack', name: 'Roof rack', price: 700, ok: S => !S.low },
    { id: 'lightbar', name: 'Light bar', price: 1200, ok: S => !S.low },
  ] },
  mirrors: { name: 'Mirrors', opts: [
    { id: 'stock', name: 'Body colour', price: 0 },
    { id: 'black', name: 'Gloss black', price: 300 },
    { id: 'carbon', name: 'Carbon', price: 700 },
  ] },
  exhaust: { name: 'Exhaust', opts: [
    { id: 'stock', name: 'Stock tips', price: 0 },
    { id: 'black', name: 'Black tips', price: 350, ok: S => !!S.FC.exh },
    { id: 'ti', name: 'Burnt titanium', price: 800, ok: S => !!S.FC.exh },
    { id: 'big', name: 'Big-bore', price: 1200, ok: S => !!S.FC.exh },
    { id: 'quad', name: 'Quad tips', price: 1400, ok: S => !!S.FC.exh },
  ] },
};
// which cars the garages will take
const modable = v => !!v && !v.dead && !!CAR_DESIGNS[v.t.style] && !v.t.moto && !v.t.boat && !v.t.air && !v.t.tracked && !v.t.bus && !v.t.mil && !v.t.armor && !v.t.extras && (v.t.L < 5.8);

// ---------- a body to build on: its curves and the shapes the factory used ----------
const ModSurf = {};
const _ms = Array.from({ length: NSEC }, () => [0, 0]);
function carSurf(key) {
  if (ModSurf[key]) return ModSurf[key];
  const T = VTYPES[key], B = prepBody(T), D = B.D, L = T.L, Wh = T.Wd / 2, W = D.win, FC = D.face;
  const S = { key, T, B, D, L, Wh, W, FC };
  S.trunk = !!(D.trunk && W.rw);
  S.hatch = !S.trunk && !D.bed;
  S.mid = !!D.intake;
  S.low = ['hyper', 'super', 'sports', 'wedge', 'teardrop'].includes(T.style);
  S.pt = (u, j, side, off) => bodyPointOut(B, clamp(u, 0, 1), clamp(j, 0, NSEC - 1), side, off, [0, 0, 0, 0, 0, 0]);
  S.sec = u => { bodySection(B, clamp(u, 0, 1), _ms); return _ms; };
  S.zOf = u => B.zOf(u);
  S.uOfZ = z => clamp(z / L + 0.5, 0, 1);
  S.top = u => B.top(clamp(u, 0, 1)); S.belt = u => B.belt(clamp(u, 0, 1));
  S.roofU0 = (W.rw ? W.rw[1] : W.side[0]) + 0.004; S.roofU1 = W.ws[0] - 0.004;
  S.hoodU0 = W.ws[1] + 0.008; S.hoodU1 = 1 - B.ne * 0.5;
  S.tu0 = B.nr * 0.55;
  S.uW0 = B.wzR / L + 0.5 + (T.wr + 0.09) / L; S.uW1 = B.wzF / L + 0.5 - (T.wr + 0.09) / L;
  // the j where the top surface reaches out to x (between the roof edge at 12 and the centre line at 16)
  S.jTopX = (u, x) => {
    const s = S.sec(u);
    if (x <= 0) return 16;
    for (let j = 15; j >= 12; j--) { const a = s[j + 1][0], b = s[j][0]; if (x >= a && x <= b) return j + (b - x) / Math.max(1e-5, b - a); }
    return 12;
  };
  // the j on the flank at height y (between the lower corner at 2 and the belt at 8), and the flank's x there
  S.jFlankY = (u, y) => {
    const s = S.sec(u);
    if (y <= s[2][1]) return 2;
    for (let j = 2; j < 8; j++) { const a = s[j][1], b = s[j + 1][1]; if (y >= a && y <= b) return j + (y - a) / Math.max(1e-5, b - a); }
    return 8;
  };
  S.flankX = (u, y) => { const j = S.jFlankY(u, y), s = _ms, j0 = Math.min(Math.floor(j), NSEC - 2); return lerp(s[j0][0], s[j0 + 1][0], j - j0); };
  // the nose and tail faces (as in the body builder)
  S.tOfW = w => w <= 1 ? 1 - Math.sqrt(Math.max(0, 1 - w * w)) : w;
  S.pOfW = w => w <= 1 ? Math.asin(clamp(w, 0, 1)) / (Math.PI / 2) : w;
  S.wOfP = p => p <= 1 ? Math.sin(p * Math.PI / 2) : p;
  S.uOfP = (p, front) => { const t = S.tOfW(S.wOfP(p)); return front ? 1 - t * B.ne : t * B.nr; };
  S.plan = u => [B.Wh * B.hwc(u) * B.end(u), B.zOf(u)];
  S.faceY = u => { const s = S.sec(u); return [s[1][1], s[8][1]]; };
  S.jAt = (u, f) => {
    const s = S.sec(u), y = lerp(s[1][1], s[8][1], f);
    for (let j = 1; j < NSEC - 1; j++) { const a = s[j][1], b = s[j + 1][1]; if (y <= b && b > a) return j + clamp((y - a) / (b - a), 0, 1); }
    return NSEC - 1.001;
  };
  // the stock exhaust tips, where the factory put them
  S.tips = [];
  if (FC.exh) {
    const [w, f, r, n = 1, gap = 0.11] = FC.exh, hw0 = B.Wh * B.hwc(0.01);
    for (const s of (w === 0 ? [0] : [1, -1])) for (let k = 0; k < n; k++) {
      const x0 = (w === 0 ? 0 : s * w * hw0) + (k - (n - 1) / 2) * gap;
      const u = Math.max(0.0005, S.tOfW(Math.min(0.999, Math.abs(x0) / hw0)) * B.nr), fy = S.faceY(u);
      S.tips.push({ x: x0, y: lerp(fy[0], fy[1], f), z: B.zOf(u), r, side: s });
    }
  }
  // the mirrors
  {
    const um = W.ws[1] - 0.03 * (4.6 / L);
    S.mirrors = D.noMirrors ? [] : [1, -1].map(s => { const P = S.pt(um, 8.4, s, 0); return { x: P[0] + s * 0.17, y: P[1] + 0.085, z: P[2] - 0.03, s, ax: P[0] + s * 0.05, ay: P[1] + 0.045 }; });
  }
  ModSurf[key] = S;
  return S;
}

// ---------- geometry under construction: smooth grids and flat pieces, with colours and uvs ----------
class ModGB {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; }
  get count() { return this.i.length; }
  v(x, y, z, col, a = 0, b = 0) { this.p.push(x, y, z); this.c.push(col.r, col.g, col.b); this.u.push(a, b); return this.p.length / 3 - 1; }
  // a grid of points [x, y, z, nx, ny, nz] (rows along, columns across), shaded smooth; each quad faces its points' normals
  grid(G, col, uv) {
    const ids = G.map((row, a) => row.map((q, b) => { const t = uv ? uv(q, a, b, G.length, row.length) : [0, 0]; return this.v(q[0], q[1], q[2], col, t[0], t[1]); }));
    for (let a = 0; a < G.length - 1; a++) for (let b = 0; b < G[0].length - 1; b++) {
      const q0 = G[a][b], q1 = G[a][b + 1], q2 = G[a + 1][b + 1], q3 = G[a + 1][b];
      const ex = q2[0] - q0[0], ey = q2[1] - q0[1], ez = q2[2] - q0[2], fx = q3[0] - q1[0], fy = q3[1] - q1[1], fz = q3[2] - q1[2];
      const nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx;
      const ox = q0[3] + q2[3], oy = q0[4] + q2[4], oz = q0[5] + q2[5];
      const i0 = ids[a][b], i1 = ids[a][b + 1], i2 = ids[a + 1][b + 1], i3 = ids[a + 1][b];
      if (nx * ox + ny * oy + nz * oz < 0) { this.i.push(i0, i2, i1, i0, i3, i2); } else { this.i.push(i0, i1, i2, i0, i2, i3); }
    }
  }
  // a flat quad facing `out` (its own vertices)
  quad(a, b, c, d, col, out, uv) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
    const t = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    const ia = this.v(a[0], a[1], a[2], col, t[0][0], t[0][1]), ib = this.v(b[0], b[1], b[2], col, t[1][0], t[1][1]), ic = this.v(c[0], c[1], c[2], col, t[2][0], t[2][1]), id = this.v(d[0], d[1], d[2], col, t[3][0], t[3][1]);
    if (out && nx * out[0] + ny * out[1] + nz * out[2] < 0) this.i.push(ia, id, ic, ia, ic, ib); else this.i.push(ia, ib, ic, ia, ic, id);
  }
  box(x0, x1, y0, y1, z0, z1, col) {
    this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], col, [0, 1, 0]);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, [0, -1, 0]);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, [0, 0, 1]);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], col, [0, 0, -1]);
    this.quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], col, [1, 0, 0]);
    this.quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], col, [-1, 0, 0]);
  }
  // any three.js geometry, moved by matrix m (planar uvs in metres from `uvAxes`, e.g. 'xz')
  geo(g, col, m, uvAxes) {
    const pos = g.attributes.position, base = this.p.length / 3, idx = g.index;
    for (let k = 0; k < pos.count; k++) {
      _v3.fromBufferAttribute(pos, k); if (m) _v3.applyMatrix4(m);
      let a = 0, b = 0;
      if (uvAxes === 'xz') { a = _v3.x; b = _v3.z; } else if (uvAxes === 'zy') { a = _v3.z; b = _v3.y; } else if (uvAxes === 'xy') { a = _v3.x; b = _v3.y; }
      this.v(_v3.x, _v3.y, _v3.z, col, a, b);
    }
    if (idx) for (let k = 0; k < idx.count; k++) this.i.push(base + idx.getX(k));
    else for (let k = 0; k < pos.count; k++) this.i.push(base + k);
  }
  // a tube between two points
  tube(a, b, r, col, seg = 8) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
    if (L < 1e-4) return;
    const q = new THREE.Quaternion().setFromUnitVectors(_mUp, _v3.set(dx / L, dy / L, dz / L));
    this.geo(new THREE.CylinderGeometry(r, r, L, seg, 1), col, new THREE.Matrix4().compose(_v3b.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, _s3b.set(1, 1, 1)));
  }
  add(o) { const base = this.p.length / 3; this.p.push(...o.p); this.c.push(...o.c); this.u.push(...o.u); for (const k of o.i) this.i.push(base + k); }
  build() {
    if (!this.i.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}
const _mUp = new THREE.Vector3(0, 1, 0), _v3b = new THREE.Vector3(), _s3b = new THREE.Vector3();

// a patch hugging the body from u0 to u1, its edges given per u by jf(u) -> [ja, jb]; lifted `off` along the surface
function modPatch(gb, S, u0, u1, jf, side, off, col, uv, step = 0.06) {
  if (u1 - u0 < 1e-4) return;
  const nu = Math.max(2, Math.ceil((u1 - u0) * S.L / step) + 1);
  const rows = [];
  let dj = 0;
  for (let a = 0; a < nu; a++) { const u = lerp(u0, u1, a / (nu - 1)), [ja, jb] = jf(u); rows.push([u, ja, jb]); dj = Math.max(dj, Math.abs(jb - ja)); }
  const nj = clamp(Math.ceil(dj * 1.6) + 1, 2, 14);
  const G = rows.map(([u, ja, jb]) => { const row = []; for (let b = 0; b < nj; b++) row.push(S.pt(u, lerp(ja, jb, b / (nj - 1)), side, off)); return row; });
  gb.grid(G, col, uv);
}
// the same over the nose or tail face (spec [w0, w1, f0, f1]: across from the centre line, up the face)
function modFacePatch(gb, S, spec, front, off, col, side, uv) {
  const [w0, w1, f0, f1] = spec;
  const pa = S.pOfW(w0), pb = S.pOfW(w1), nu = 18, rows = [];
  let dj = 0;
  for (let a = 0; a < nu; a++) {
    const u = S.uOfP(lerp(pa, pb, a / (nu - 1)), front), ja = S.jAt(u, f0), jb = S.jAt(u, f1);
    rows.push([u, ja, jb]); dj = Math.max(dj, Math.abs(jb - ja));
  }
  const nj = clamp(Math.ceil(dj * 2) + 1, 2, 10);
  const G = rows.map(([u, ja, jb], a) => { const row = []; for (let b = 0; b < nj; b++) { const P = S.pt(u, lerp(ja, jb, b / (nj - 1)), side, off); if (a === 0 && pa === 0) P[0] = 0; row.push(P); } return row; });
  gb.grid(G, col, uv);
}
// the stretches of u along the top with no glass (and no pickup bed) between u0 and u1
function topRuns(S, u0, u1) {
  const cuts = [];
  if (S.W.ws) cuts.push([S.W.ws[0] - 0.004, S.W.ws[1] + 0.004]);
  if (S.W.rw) cuts.push([S.W.rw[0] - 0.004, S.W.rw[1] + 0.004]);
  if (S.D.bed) cuts.push([S.D.bed[0] - 0.01, S.D.bed[1] + 0.01]);
  let runs = [[u0, u1]];
  for (const [c0, c1] of cuts) runs = runs.flatMap(([a, b]) => (c1 <= a || c0 >= b) ? [[a, b]] : [[a, Math.min(b, c0)], [Math.max(a, c1), b]].filter(r => r[1] - r[0] > 0.01));
  return runs;
}

// ---------- materials ----------
const ModMats = { paint: {}, neon: {} };
// shader extras for the special finishes: a colour flip by viewing angle (pearl, chameleon) and glitter (flake)
function modPaintShader(m, kind, colB, amt) {
  m.userData.colB = { value: new THREE.Color(colB) };
  m.onBeforeCompile = sh => {
    sh.uniforms.uColB = m.userData.colB;
    if (kind === 'flake') {
      // glitter: each 6 mm cell of the paint tilts its own flake a different way, under a smooth clear coat
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlakeP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlakeP = position;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlakeP;\nvec3 flakeHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }')
        .replace('#include <lights_physical_fragment>', '{ vec3 fr = flakeHash(floor(vFlakeP * 160.0)) * 2.0 - 1.0; normal = normalize(normal + fr * 0.38); }\n#include <lights_physical_fragment>');
    } else {
      // face-on you see the paint colour; toward the edges it turns to the second colour (black accents stay black)
      const k = kind === 'chameleon' ? '1.0 - smoothstep(0.1, 0.95, nv)' : '(1.0 - smoothstep(0.05, 0.75, nv)) * ' + amt.toFixed(2);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uColB;')
        .replace('#include <lights_physical_fragment>', `{ float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uColB * vColor.rgb, ${k}); }
        #include <lights_physical_fragment>`);
    }
  };
  m.customProgramCacheKey = () => 'modpaint-' + kind;
}
const Mods = {
  // the paint material for a colour and finish (shared between cars that match)
  paintMat(hex, finish = 'stock', pearl = null, decal = false) {
    if (!finish || finish === 'stock') { if (!decal) return paintMat(hex); }
    const q = Save.d.settings.quality, hi = q === 'high';
    const key = [hex, finish, pearl || '', q, decal ? 'd' : ''].join('|');
    let m = ModMats.paint[key];
    if (m) return m;
    const col = C(hex), env = World.envMap;
    const P = hi ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const base = { color: col, vertexColors: true, envMap: env };
    const spec = {
      stock: { metalness: 0.45, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.0 },
      gloss: { metalness: 0.06, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.0 },
      metallic: { metalness: 0.68, roughness: 0.27, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.1 },
      pearl: { metalness: 0.5, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 },
      candy: { metalness: 0.78, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.25 },
      flake: { metalness: 0.75, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2 },
      satin: { metalness: 0.32, roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.45, envMapIntensity: 0.9 },
      matte: { metalness: 0.08, roughness: 0.82, clearcoat: 0, clearcoatRoughness: 1, envMapIntensity: 0.6 },
      chameleon: { metalness: 0.62, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.15 },
      chrome: { metalness: 1.0, roughness: 0.05, clearcoat: 0, clearcoatRoughness: 0, envMapIntensity: 1.5 },
    }[finish] || {};
    const o = Object.assign({}, base, spec);
    if (!hi) { delete o.clearcoat; delete o.clearcoatRoughness; if (finish === 'matte') o.roughness = 0.8; }
    if (finish === 'chrome') o.color = col.clone().lerp(C('#ffffff'), 0.35);
    if (finish === 'candy') o.color = col.clone().multiplyScalar(0.85);
    m = new P(o);
    if (finish === 'pearl') modPaintShader(m, 'pearl', pearl || '#e8f0ff', 0.55);
    if (finish === 'chameleon') modPaintShader(m, 'chameleon', pearl || '#3a8cff', 1);
    if (finish === 'flake') modPaintShader(m, 'flake', '#ffffff', 1);
    if (decal) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; }
    addLampLight(m, 0.55);
    m.userData.mod = true;
    if (!decal) m.userData.carPaint = true;
    ModMats.paint[key] = m;
    return m;
  },
  // carbon fibre: a twill weave under a clear coat
  carbonMat() {
    if (ModMats.carbon) return ModMats.carbon;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#101113'; g.fillRect(0, 0, 128, 128);
    const n = 8, s = 128 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const horiz = ((i + j * 2) % 4) < 2;
      const grd = horiz ? g.createLinearGradient(i * s, j * s, i * s, j * s + s) : g.createLinearGradient(i * s, j * s, i * s + s, j * s);
      grd.addColorStop(0, '#16171a'); grd.addColorStop(0.5, horiz ? '#3a3d42' : '#2a2c30'); grd.addColorStop(1, '#16171a');
      g.fillStyle = grd; g.fillRect(i * s + 0.5, j * s + 0.5, s - 1, s - 1);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    t.repeat.set(9, 9);
    const hi = Save.d.settings.quality === 'high';
    ModMats.carbon = hi ? new THREE.MeshPhysicalMaterial({ map: t, metalness: 0.25, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.05, envMap: World.envMap, envMapIntensity: 1.0 })
      : new THREE.MeshStandardMaterial({ map: t, metalness: 0.3, roughness: 0.36, envMap: World.envMap, envMapIntensity: 1.0 });
    addLampLight(ModMats.carbon, 0.55);
    ModMats.carbon.userData.mod = true;
    return ModMats.carbon;
  },
  chromeMat() {
    if (!ModMats.chrome) { ModMats.chrome = addLampLight(new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 0.1, envMap: World.envMap, envMapIntensity: 1.4 }), 0.55); ModMats.chrome.userData.mod = true; }
    return ModMats.chrome;
  },
  // the decals: number roundels, the checker band and the flames, all in one atlas
  decalMat() {
    if (ModMats.decal) return ModMats.decal;
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const g = c.getContext('2d');
    // [0..512] x [0..256]: flames, drawn left (nose) to right (back), the tongues licking back
    {
      g.save(); g.beginPath(); g.rect(0, 0, 512, 256); g.clip();
      const R = mulberry32(77);
      const tongue = (y0, len, wid, col) => {
        g.beginPath(); g.moveTo(0, y0 - wid);
        const k = 4 + Math.floor(R() * 3);
        for (let i = 1; i <= k; i++) { const t = i / k, x = len * t, w = wid * (1 - t * 0.85), y = y0 + Math.sin(t * 6 + R()) * 10; g.quadraticCurveTo(x - len / k * 0.5, y - w * 1.4, x, y - w * 0.2); }
        g.quadraticCurveTo(len + 40, y0 + 4, len * 0.92, y0 + 8);
        for (let i = k; i >= 1; i--) { const t = i / k, x = len * t * 0.96, w = wid * (1 - t * 0.85), y = y0 + Math.sin(t * 6) * 10; g.quadraticCurveTo(x + len / k * 0.3, y + w * 1.3, x - len / k * 0.6, y + w * 0.3); }
        g.lineTo(0, y0 + wid); g.closePath();
        const grd = g.createLinearGradient(0, 0, len, 0); grd.addColorStop(0, '#fff6b0'); grd.addColorStop(0.25, col[0]); grd.addColorStop(0.65, col[1]); grd.addColorStop(1, col[2]);
        g.fillStyle = grd; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(40,10,0,0.85)'; g.stroke();
      };
      for (let i = 0; i < 6; i++) tongue(30 + i * 40 + R() * 10, 260 + R() * 220, 20 + R() * 8, ['#ffd23a', '#ff7a14', '#d81e10']);
      g.restore();
    }
    // [512..768] x [0..256]: a race number roundel (the number is drawn per car on the plate canvas; this is the disc)
    { g.fillStyle = '#f4f4f0'; g.beginPath(); g.arc(640, 128, 118, 0, TAU); g.fill(); g.lineWidth = 10; g.strokeStyle = '#141414'; g.stroke(); }
    // [768..1024] x [0..256]: checkers
    { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#111214' : '#f2f2ee'; g.fillRect(768 + i * 32, j * 32, 32, 32); } }
    // [0..1024] x [256..512]: the numbers 0-9 in bold black, 102 px cells
    { g.fillStyle = '#141414'; g.font = '900 120px "Oswald", "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let d = 0; d < 10; d++) g.fillText(String(d), 51 + d * 102.4, 384); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    ModMats.decal = addLampLight(new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, metalness: 0.1, roughness: 0.32, envMap: World.envMap, envMapIntensity: 0.8, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 0.55);
    ModMats.decal.userData.mod = true;
    return ModMats.decal;
  },
  // underglow: a soft rounded oblong of light on the ground
  neonMat(hex) {
    let m = ModMats.neon[hex];
    if (m) return m;
    if (!ModMats.neonTex) {
      const c = document.createElement('canvas'); c.width = 64; c.height = 128;
      const g = c.getContext('2d'), img = g.createImageData(64, 128);
      for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
        const dx = Math.max(0, Math.abs(x - 31.5) - 12) / 20, dy = Math.max(0, Math.abs(y - 63.5) - 38) / 26, d = Math.hypot(dx, dy);
        const a = Math.max(0, 1 - d) ** 2 * (Math.abs(x - 31.5) < 10 && Math.abs(y - 63.5) < 36 ? 0.55 : 1);
        const i = (y * 64 + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = Math.round(a * 255);
      }
      g.putImageData(img, 0, 0);
      ModMats.neonTex = new THREE.CanvasTexture(c);
    }
    m = new THREE.MeshBasicMaterial({ map: ModMats.neonTex, color: C(hex), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    m.userData.tube = new THREE.MeshBasicMaterial({ color: C(hex).multiplyScalar(2.2) });
    m.userData.mod = true;
    ModMats.neon[hex] = m;
    return m;
  },

  // ---------- building the parts (model space: x left, y up, z forward) ----------
  // buckets: paint (body colour), trim (dark), chrome, carbon, decal (second colour), tex (atlas decals), lit (lamps)
  build(v, mods) {
    const S = carSurf(v.type), T = S.T, D = S.D, L = S.L, Wh = S.Wh;
    const K = { paint: new ModGB(), trim: new ModGB(), chrome: new ModGB(), carbon: new ModGB(), decal: new ModGB(), decalDoor: new ModGB(), tex: new ModGB(), texDoor: new ModGB(), lit: new ModGB() };
    const white = C(0xffffff), dark = C(0x141517), satin = C(0x2a2c30), black = C(0x08090a);
    const uvXZ = q => [q[0] * 0.5, q[2] * 0.5], uvZY = q => [q[2] * 0.5, q[1] * 0.5];
    const door = D.door, inDoor = (u0, u1) => [Math.max(u0, door[0]), Math.min(u1, door[1])];
    // a patch on the flanks, split so the driver's door part can swing open with the door
    const flank = (key, u0, u1, jf, off, col, uv) => {
      for (const s of [1, -1]) {
        if (s > 0 && !D.noDoorCut) {
          const [d0, d1] = inDoor(u0, u1);
          if (d1 > d0) {
            modPatch(K[key], S, u0, Math.min(u1, d0), jf, s, off, col, uv);
            modPatch(K[key + 'Door'], S, d0, d1, jf, s, off, col, uv);
            modPatch(K[key], S, Math.max(u0, d1), u1, jf, s, off, col, uv);
            continue;
          }
        }
        modPatch(K[key], S, u0, u1, jf, s, off, col, uv);
      }
    };
    // ---- liveries in the second colour ----
    const lv = mods.livery || 'none';
    const topStripe = (x0, x1, sides = [1, -1]) => {
      for (const [ua, ub] of topRuns(S, 0.006, 0.994)) for (const s of sides) {
        // stop where the body gets too narrow for the stripe (the very nose and tail)
        let a = ua, b = ub;
        while (a < b && S.sec(a)[12][0] < x1 + 0.03) a += 0.004;
        while (b > a && S.sec(b)[12][0] < x1 + 0.03) b -= 0.004;
        if (b - a < 0.02) continue;
        modPatch(K.decal, S, a, b, u => [S.jTopX(u, x1), S.jTopX(u, x0)], s, 0.0035, white, null, 0.05);
      }
    };
    if (lv === 'twin') { topStripe(0.05, 0.19); }
    else if (lv === 'wide') topStripe(0, 0.24);
    else if (lv === 'offset') { const xs = [[0.12, 0.3], [0.36, 0.42]]; for (const [a, b] of xs) topStripe(a, b, [1]); }
    else if (lv === 'shoulder' || lv === 'pin' || lv === 'rocker') {
      const bands = lv === 'shoulder' ? [[-0.15, -0.04]] : lv === 'pin' ? [[-0.07, -0.058], [-0.045, -0.037]] : null;
      if (bands) for (const [a, b] of bands) flank('decal', 0.03, 0.97, u => { const yb = S.belt(u); return [S.jFlankY(u, yb + a), S.jFlankY(u, yb + b)]; }, 0.0035, white);
      else flank('decal', S.uW0 - 0.05, S.uW1 + 0.05, u => { const s = S.sec(u), y0 = s[2][1] + 0.04; return [S.jFlankY(u, y0), S.jFlankY(u, y0 + 0.11)]; }, 0.0035, white);
    }
    else if (lv === 'roof') { for (const s of [1, -1]) modPatch(K.decal, S, S.roofU0, S.roofU1, () => [13.2, 16], s, 0.003, white); }
    else if (lv === 'lower') {
      const yl = u => S.sec(u)[2][1] + (S.belt(u) - S.sec(u)[2][1]) * 0.4;
      flank('decal', 0.004, 0.996, u => [2.02, Math.max(2.05, S.jFlankY(u, Math.max(yl(0.5), S.sec(u)[2][1] + 0.03)))], 0.003, white);
    }
    else if (lv === 'checker') {
      // a checkered band across the hood just behind the nose and down both flanks
      const ua = lerp(S.hoodU0, S.hoodU1, 0.55), ub = Math.min(S.hoodU1, ua + 0.06);
      const sq = (u0, u1, j0, j1, s) => modPatch(K.tex, S, u0, u1, () => [j0, j1], s, 0.004, white, (q, a, b, na, nb) => [0.75 + 0.25 * (a / (na - 1)) * 1.0, 0.5 + 0.5 * (b / (nb - 1))], 0.03);
      for (const s of [1, -1]) { sq(ua, ub, 12.4, 16, s); sq(ua, ub, 5.2, 8.6, s); }
    }
    else if (lv === 'flames') {
      // from the nose back over the front fenders and hood: the texture runs nose (left) to back (right)
      const u0 = S.hoodU0, u1 = 0.985, jr = [5.2, 16];
      for (const s of [1, -1]) modPatch(K.tex, S, u0, u1, () => jr, s, 0.0045, white, (q, a, b, na, nb) => [0.5 * (1 - a / (na - 1)), 0.5 + 0.5 * (b / (nb - 1))], 0.04);
    }
    else if (lv === 'number') {
      // a white disc with a black number on each front door and the hood (number drawn into the atlas digits)
      const num = String(mods.num != null ? mods.num : (v.id * 7 + 13) % 100);
      const disc = (u, j, s, rad, key) => {
        // a little patch on the surface round (u, j), mapped onto the roundel
        const du = rad / S.L, s2 = S.sec(u), j0 = Math.min(Math.floor(j), NSEC - 2);
        const dj = rad / Math.max(0.02, Math.hypot(s2[j0 + 1][0] - s2[j0][0], s2[j0 + 1][1] - s2[j0][1]));
        modPatch(K[key], S, u - du, u + du, () => [j - dj, j + dj], s, 0.004, white, (q, a, b, na, nb) => [0.5 + 0.25 * (a / (na - 1)), 0.5 + 0.5 * (b / (nb - 1))], 0.02);
        // the digits on top: someone looking at the left flank reads toward the back, on the right toward the front
        const digits = num.split(''), w = rad * 0.62;
        digits.forEach((ch, k) => {
          const d = +ch, off = (k - (digits.length - 1) / 2) * w * 0.9 / S.L, uc = s > 0 ? u - off : u + off;
          modPatch(K[key], S, uc - w / 2 / S.L, uc + w / 2 / S.L, () => [j - dj * 0.72, j + dj * 0.72], s, 0.0048, white,
            (q, a, b, na, nb) => [(d + (s > 0 ? 1 - a / (na - 1) : a / (na - 1))) * 102.4 / 1024, 0.06 + 0.38 * (b / (nb - 1))], 0.012);
        });
      };
      const ud = (door[0] + door[1]) / 2;
      disc(ud, S.jFlankY(ud, (S.sec(ud)[2][1] + S.belt(ud)) / 2), 1, 0.27, 'texDoor');
      disc(ud, S.jFlankY(ud, (S.sec(ud)[2][1] + S.belt(ud)) / 2), -1, 0.27, 'tex');
    }
    // ---- spoilers ----
    const sp = mods.spoiler || 'stock';
    if (sp === 'lip' && S.trunk) {
      const u = S.tu0 + 0.01;
      const across = [];
      for (let k = 0; k <= 10; k++) across.push([13.4 + 2.6 * k / 10, 1]);
      for (let k = 9; k >= 0; k--) across.push([13.4 + 2.6 * k / 10, -1]);
      const G = [0, 1, 2].map(r => across.map(([j, s]) => {
        const P = S.pt(r === 0 ? u + 0.035 : u, j, s, 0.002);
        if (r === 1) { P[0] += P[3] * 0.05; P[1] += P[4] * 0.05 + 0.012; P[2] += P[5] * 0.05 - 0.03; }
        return P;
      }));
      // normals for winding: up and back
      for (const row of G) for (const q of row) { q[3] = 0; q[4] = 1; q[5] = -0.6; }
      K.paint.grid(G, white);
      // close the two ends
      for (const c of [0, G[0].length - 1]) { const sx = Math.sign(G[1][c][0]) || 1; K.paint.quad(G[0][c], G[1][c], G[2][c], G[2][c], white, [sx, 0, 0]); }
    }
    if (sp === 'roof' && S.hatch) {
      const u = S.roofU0 + 0.012;
      const hw = S.sec(u)[13][0] * 0.98, y = S.top(u) + 0.01, z = S.zOf(u);
      K.paint.geo(new THREE.BoxGeometry(hw * 2, 0.03, 0.26), white, M4(0, y + 0.02, z - 0.1, -0.12));
      for (const s of [1, -1]) K.paint.geo(new THREE.BoxGeometry(0.02, 0.06, 0.24), white, M4(s * (hw - 0.01), y, z - 0.1, -0.12));
    }
    if ((sp === 'mid' || sp === 'gt' || sp === 'swan') && S.trunk) {
      const big = sp !== 'mid', u = S.tu0 + 0.04, yb = S.top(u), z = S.zOf(u);
      const span = Math.min(T.Wd * (big ? 0.94 : 0.8), big ? 1.86 : 1.5), chord = big ? 0.3 : 0.2, h = big ? 0.34 : 0.15;
      const y = yb + h, aoa = big ? 0.13 : 0.08;
      const blade = new THREE.CylinderGeometry(1, 1, 1, 14, 1).rotateZ(Math.PI / 2);
      (big ? K.carbon : K.paint).geo(blade, white, M4(0, y, z, aoa, 0, 0, span, 0.026, chord / 2), big ? 'xz' : null);
      if (big) K.trim.geo(new THREE.BoxGeometry(span * 0.98, 0.022, 0.012), dark, M4(0, y + 0.02, z - chord / 2 + 0.01, aoa));
      for (const s of [1, -1]) {
        K.trim.geo(new THREE.BoxGeometry(0.014, big ? 0.24 : 0.12, chord * 1.35), dark, M4(s * span / 2, y - (big ? 0.04 : 0.02), z - 0.02));
        if (sp === 'swan') {
          // swan necks: up from the boot lid and over, holding the wing from above
          const x = s * span * 0.22, pts = [];
          for (let k = 0; k <= 6; k++) { const t = k / 6, a = t * Math.PI * 0.85; pts.push([x, yb + 0.02 + Math.sin(a) * (h + 0.07), z + 0.1 - (1 - Math.cos(a)) * 0.09]); }
          for (let k = 0; k < pts.length - 1; k++) K.trim.tube(pts[k], pts[k + 1], 0.018, dark, 6);
        } else {
          const x = s * span * (big ? 0.27 : 0.36);
          K.trim.geo(new THREE.BoxGeometry(0.03, h + 0.01, big ? 0.14 : 0.1), dark, M4(x, yb + h / 2, z));
        }
      }
    }
    // ---- front ----
    const fr = mods.front || 'stock';
    if (fr === 'splitter' || fr === 'canards') {
      for (const s of [1, -1]) {
        const N = 16, pts = [];
        for (let k = 0; k <= N; k++) {
          const p = 1.08 * k / N, u = S.uOfP(Math.max(1e-4, p), true), [px, pz] = S.plan(u), y = S.faceY(u)[0] + 0.008;
          // the outline's outward normal (forward at the centre line, sideways at the corner)
          const u2 = S.uOfP(Math.min(1.2, p + 0.02), true), [qx, qz] = S.plan(u2);
          let nx = -(qz - pz), nz = (qx - px); const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
          pts.push({ x: px * s, z: pz, y, nx: nx * s, nz });
        }
        const G = [[], []];
        for (const q of pts) { G[0].push([q.x - q.nx * 0.18, q.y, q.z - q.nz * 0.18, 0, 1, 0]); G[1].push([q.x + q.nx * 0.075, q.y + 0.004, q.z + q.nz * 0.075, 0, 1, 0]); }
        K.trim.grid(G, satin);
        const lip = [G[1].map(q => [q[0], q[1], q[2], q[0], 0, q[2]]), G[1].map(q => [q[0], q[1] - 0.022, q[2], q[0], 0, q[2]])];
        K.trim.grid(lip, satin);
        if (fr === 'canards') for (const [f, w] of [[0.2, 0.86], [0.34, 0.8]]) {
          const u = S.uOfP(S.pOfW(w), true), fy = S.faceY(u), [px, pz] = S.plan(u), y = lerp(fy[0], fy[1], f);
          K.carbon.geo(new THREE.BoxGeometry(0.1, 0.008, 0.2), white, M4(s * (px + 0.02), y, pz - 0.05, 0, s * 0.95, s * -0.32), 'xz');
        }
      }
    }
    if (fr === 'chrome') {
      for (const s of [1, -1]) { modFacePatch(K.chrome, S, [0, 1.06, 0.04, 0.13], true, 0.014, C(0xeef2f6), s); modFacePatch(K.chrome, S, [0, 1.06, 0.03, 0.12], false, 0.014, C(0xeef2f6), s); }
    }
    if (fr === 'bullbar') {
      const zf = L / 2 + 0.09, y0 = D.frontY + 0.04, y1 = Math.min(S.belt(0.995) + 0.08, y0 + 0.68), r = 0.03, xs = 0.4, xw = Math.min(Wh - 0.12, 0.78);
      for (const s of [1, -1]) {
        K.trim.tube([s * xs, y0, zf], [s * xs, y1, zf], r, dark);
        K.trim.tube([s * xs, y1, zf], [s * xw, y1 - 0.08, zf - 0.22], r * 0.85, dark);
        K.trim.tube([s * xs, y0 + 0.16, zf], [s * xw, y0 + 0.12, zf - 0.28], r * 0.85, dark);
        K.trim.box(s * xs - 0.05, s * xs + 0.05, y0 - 0.02, y0 + 0.04, zf - 0.3, zf + 0.02, dark);
      }
      K.trim.tube([-xs, y1, zf], [xs, y1, zf], r, dark);
      K.trim.tube([-xs, y0 + 0.24, zf + 0.01], [xs, y0 + 0.24, zf + 0.01], r * 0.8, dark);
      K.trim.box(-xs + 0.02, xs - 0.02, y0 + 0.02, y0 + 0.2, zf - 0.008, zf + 0.008, C(0x1c1d20));
    }
    // ---- skirts ----
    const sk = mods.skirts || 'stock', wide = mods.fenders === 'wide';
    if (sk !== 'stock' || wide) {
      const key = sk === 'carbon' ? 'carbon' : 'paint', off = wide ? 0.05 : 0.014;
      for (const s of [1, -1]) {
        modPatch(K[key], S, S.uW0, S.uW1, () => [1.7, 3.0], s, off, white, key === 'carbon' ? uvZY : null);
        const G = [[], []];
        for (let k = 0; k <= 12; k++) { const u = lerp(S.uW0, S.uW1, k / 12), P = S.pt(u, 1.7, s, off); G[0].push(P); G[1].push([P[0], P[1] - 0.04, P[2], P[3], 0, 0]); }
        G[0] = G[0].map(q => [q[0], q[1], q[2], q[3], 0, 0]);
        K[key].grid(G, white, key === 'carbon' ? uvZY : null);
      }
    }
    // ---- rear ----
    const rr = mods.rear || 'stock';
    if (rr !== 'stock') {
      const big = rr === 'race', y = D.rearY, z0 = -L / 2 + 0.03, zl = big ? 0.42 : 0.32, span = Math.min(T.Wd * (big ? 0.72 : 0.6), 1.3);
      K.trim.geo(new THREE.BoxGeometry(span, 0.012, zl), satin, M4(0, y - 0.005, z0 + zl / 2, -0.12));
      const nf = big ? 6 : 4, fh = big ? 0.16 : 0.1;
      for (let k = 0; k < nf; k++) { const x = lerp(-span / 2 + 0.06, span / 2 - 0.06, k / (nf - 1)); K.trim.geo(new THREE.BoxGeometry(0.012, fh, zl), dark, M4(x, y - fh / 2 + 0.02, z0 + zl / 2, -0.12)); }
      if (big) K.carbon.geo(new THREE.BoxGeometry(span + 0.06, 0.03, 0.05), white, M4(0, y - 0.02, z0 - 0.01), 'xz');
    }
    // ---- fenders: flares round the arches ----
    const fe = mods.fenders || 'stock';
    if (fe !== 'stock') {
      const depth = fe === 'wide' ? 0.075 : 0.038, band = fe === 'wide' ? 0.12 : 0.085;
      for (const wz of S.B.wheelZ) {
        const R0 = T.wr + 0.075;
        for (const s of [1, -1]) {
          const G = [], Lp = [];
          const n = 18;
          for (let k = 0; k <= n; k++) {
            const a = lerp(-0.12, Math.PI + 0.12, k / n), row = [];
            const ends = smooth01(Math.min(k, n - k) / 3);
            for (const rr2 of [R0 - 0.002, R0 + band * 0.45, R0 + band]) {
              const z = wz + rr2 * Math.cos(a), y = T.wr + rr2 * Math.sin(a), u = S.uOfZ(z);
              const fx = S.flankX(u, Math.max(y, S.sec(u)[2][1] + 0.01));
              const out = depth * ends * (1 - smooth01((rr2 - R0) / band) * 0.92);
              row.push([s * (fx + out + 0.004), y, z, s, 0, 0]);
            }
            G.push(row);
            const z = wz + R0 * Math.cos(a), y = T.wr + R0 * Math.sin(a), u = S.uOfZ(z), fx = S.flankX(u, Math.max(y, S.sec(u)[2][1] + 0.01));
            Lp.push([[s * (fx - 0.01), y, z], [s * (fx + depth * ends + 0.004), y, z]]);
          }
          K.paint.grid(G, white);
          // the lip under the edge, facing the tyre
          const lip = [Lp.map(([a]) => [a[0], a[1], a[2], 0, -1, 0]), Lp.map(([, b]) => [b[0], b[1], b[2], 0, -1, 0])];
          K.paint.grid(lip, white);
        }
      }
    }
    // ---- hood ----
    const hd = mods.hood || 'stock';
    if (hd === 'scoop' && !S.mid) {
      const u = lerp(S.hoodU0, S.hoodU1, 0.4), y = S.top(u), z = S.zOf(u);
      K.paint.geo(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2), white, M4(0, y - 0.012, z, 0, 0, 0, 0.27, 0.085, 0.42));
      K.trim.geo(new THREE.BoxGeometry(0.34, 0.045, 0.02), black, M4(0, y + 0.03, z + 0.36, -0.2));
    }
    if (hd === 'vents') {
      const u0 = lerp(S.hoodU0, S.hoodU1, 0.5), u1 = Math.min(S.hoodU1 - 0.01, u0 + 0.36 / L);
      const hwv = Math.min(0.5, S.sec(u0)[13][0] * 0.82);
      for (const s of [1, -1]) {
        modPatch(K.trim, S, u0, u1, u => [S.jTopX(u, hwv), S.jTopX(u, hwv - 0.24)], s, 0.003, black);
        for (let k = 0; k < 5; k++) { const ua = lerp(u0, u1, (k + 0.3) / 5), ub = ua + 0.012 / L * 2.5; modPatch(K.trim, S, ua, ub, u => [S.jTopX(u, hwv - 0.01), S.jTopX(u, hwv - 0.23)], s, 0.009, satin); }
      }
    }
    if (hd === 'carbon') for (const s of [1, -1]) modPatch(K.carbon, S, S.hoodU0, S.hoodU1, () => [14.25, 16], s, 0.0028, white, uvXZ);
    // ---- roof ----
    const rf = mods.roof || 'stock';
    if (rf === 'carbon') for (const s of [1, -1]) modPatch(K.carbon, S, S.roofU0 + 0.004, S.roofU1 - 0.004, () => [13.5, 16], s, 0.0028, white, uvXZ);
    if (rf === 'scoop') {
      const u = S.roofU1 - 0.07, y = S.top(u), z = S.zOf(u);
      K.paint.geo(new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), white, M4(0, y - 0.01, z, 0, 0, 0, 0.17, 0.075, 0.3));
      K.trim.geo(new THREE.BoxGeometry(0.2, 0.04, 0.02), black, M4(0, y + 0.03, z + 0.26, -0.25));
    }
    if (rf === 'rack' || rf === 'lightbar') {
      const ua = S.roofU0 + 0.03, ub = S.roofU1 - 0.03, tw = S.sec((ua + ub) / 2)[13][0] * 0.82;
      if (rf === 'rack') {
        for (const s of [1, -1]) {
          const pts = []; for (let k = 0; k <= 4; k++) { const u = lerp(ua, ub, k / 4); pts.push([s * tw, S.top(u) + 0.055, S.zOf(u)]); }
          for (let k = 0; k < 4; k++) K.trim.tube(pts[k], pts[k + 1], 0.016, dark, 6);
          for (let k = 0; k <= 4; k += 2) { const u = lerp(ua, ub, k / 4); K.trim.box(s * tw - 0.02, s * tw + 0.02, S.top(u) - 0.01, S.top(u) + 0.055, S.zOf(u) - 0.03, S.zOf(u) + 0.03, dark); }
        }
        for (let k = 0; k < 4; k++) { const u = lerp(ua, ub, (k + 0.5) / 4), y = S.top(u) + 0.075; K.trim.tube([-tw, y, S.zOf(u)], [tw, y, S.zOf(u)], 0.014, dark, 6); }
        // a low basket on top
        const yb = S.top((ua + ub) / 2) + 0.16, za = S.zOf(lerp(ua, ub, 0.15)), zb = S.zOf(lerp(ua, ub, 0.85)), bx = tw * 0.92;
        for (const [a, b] of [[[-bx, yb, za], [bx, yb, za]], [[-bx, yb, zb], [bx, yb, zb]], [[-bx, yb, za], [-bx, yb, zb]], [[bx, yb, za], [bx, yb, zb]]]) K.trim.tube(a, b, 0.012, dark, 6);
        for (const x of [-bx, bx]) for (const z of [za, zb]) K.trim.tube([x, yb - 0.09, z], [x, yb, z], 0.01, dark, 5);
      } else {
        const u = ub - 0.01, y = S.top(u) + 0.075, z = S.zOf(u), span = Math.min(tw * 2.1, 1.25);
        K.trim.box(-span / 2, span / 2, y - 0.045, y + 0.045, z - 0.05, z + 0.04, dark);
        for (const s of [1, -1]) K.trim.box(s * tw - 0.02, s * tw + 0.02, S.top(u) - 0.01, y - 0.04, z - 0.03, z + 0.01, dark);
        const lens = new THREE.CircleGeometry(0.034, 12);
        for (let k = 0; k < 6; k++) { const x = lerp(-span / 2 + 0.08, span / 2 - 0.08, k / 5); K.lit.geo(lens, white, M4(x, y, z + 0.042)); }
      }
    }
    // ---- mirrors ----
    const mi = mods.mirrors || 'stock';
    if (mi !== 'stock') for (const m of S.mirrors) {
      const g = new THREE.SphereGeometry(1, 14, 9);
      (mi === 'carbon' ? K.carbon : K.trim).geo(g, mi === 'carbon' ? white : C(0x0b0c0d), M4(m.x, m.y, m.z, 0, 0, 0, 0.121, 0.073, 0.064), mi === 'carbon' ? 'zy' : null);
    }
    // ---- exhaust tips over the factory ones ----
    const ex = mods.exhaust || 'stock';
    if (ex !== 'stock' && S.tips.length) {
      const tipsAt = ex === 'quad' ? S.tips.flatMap(t => [Object.assign({}, t, { x: t.x + 0.06 }), Object.assign({}, t, { x: t.x - 0.06 })]) : S.tips;
      const rk = ex === 'big' ? 1.6 : ex === 'quad' ? 0.95 : 1.12;
      for (const t of tipsAt) {
        const r = t.r * rk, seg = 16;
        const tube = new THREE.CylinderGeometry(r, r * 0.95, 0.15, seg, 3, true).rotateX(Math.PI / 2);
        const pos = tube.attributes.position, cols = [];
        const g = new ModGB();
        for (let k = 0; k < pos.count; k++) {
          const zz = pos.getZ(k);
          let col = ex === 'black' ? C(0x18191b) : C(0xe8ecf0);
          if (ex === 'ti') { const f = clamp((zz + 0.075) / 0.15, 0, 1); col = new THREE.Color().setRGB(lerp(0.85, 0.35, f), lerp(0.62, 0.28, f), lerp(0.25, 0.75, f)); }
          cols.push(col);
        }
        const m = M4(t.x, t.y, t.z + 0.02);
        for (let k = 0; k < pos.count; k++) { _v3.fromBufferAttribute(pos, k).applyMatrix4(m); g.v(_v3.x, _v3.y, _v3.z, cols[k]); }
        for (let k = 0; k < tube.index.count; k++) g.i.push(tube.index.getX(k));
        K.chrome.add(g);
        K.chrome.geo(new THREE.RingGeometry(r * 0.82, r, seg).rotateY(Math.PI), ex === 'black' ? C(0x18191b) : ex === 'ti' ? C(0x5a4ab8) : C(0xe8ecf0), M4(t.x, t.y, t.z - 0.055));
        K.trim.geo(new THREE.CircleGeometry(r * 0.84, seg).rotateY(Math.PI), C(0x040405), M4(t.x, t.y, t.z - 0.04));
      }
    }
    // ---- neon tubes under the sills ----
    const nn = mods.neon;
    const neonTube = new ModGB();
    if (nn) for (const s of [1, -1]) neonTube.box(s * (Wh - 0.16) - 0.015, s * (Wh - 0.16) + 0.015, D.sill - 0.05, D.sill - 0.03, S.zOf(S.uW0) + 0.1, S.zOf(S.uW1) - 0.1, white);
    const out = {};
    for (const k in K) out[k] = K[k].build();
    out.neon = neonTube.build();
    return out;
  },

  // ---------- plates ----------
  plateGeo(key) {
    const S = carSurf(key);
    if (S.plateGeo !== undefined) return S.plateGeo;
    const FC = S.FC, gb = new ModGB();
    const mk = (front, fc) => {
      const u = front ? 0.9995 : 0.0005, [y0, y1] = S.faceY(u), fh = Math.max(0.1, y1 - y0), yc = lerp(y0, y1, fc);
      const spec = [0, 0.25 / (S.B.Wh * S.B.hwc(u)), (yc - 0.06 - y0) / fh, (yc + 0.06 - y0) / fh];
      // the text reads left to right for someone facing the plate: from -x to +x at the front, +x to -x at the back
      for (const s of [1, -1]) modFacePatch(gb, S, spec, front, 0.0125, C(0xffffff), s, (q, a, b, na, nb) => {
        const t = a / (na - 1) * 0.5;
        const xs = front ? (s > 0 ? 0.5 + t : 0.5 - t) : (s > 0 ? 0.5 - t : 0.5 + t);
        return [xs, (front ? 0.5 : 0) + 0.5 * (b / (nb - 1))];
      });
    };
    if (FC.plate != null) mk(true, FC.plate);
    if (FC.plateR != null) mk(false, FC.plateR);
    S.plateGeo = gb.build();
    return S.plateGeo;
  },
  // the plate texture for one car: front plate in the top half, back plate in the bottom half
  plateTex(style, text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    for (const half of [0, 1]) {
      const y0 = half * 64;
      g.save(); g.translate(0, y0);
      const bg = { city: '#f4f2ea', classic: '#111214', sunset: null, race: '#f6f6f4', black: '#0e0f10' }[style] || '#f4f2ea';
      if (style === 'sunset') { const grd = g.createLinearGradient(0, 0, 0, 64); grd.addColorStop(0, '#ff9a3c'); grd.addColorStop(0.55, '#ff5a7a'); grd.addColorStop(1, '#6a3ab8'); g.fillStyle = grd; } else g.fillStyle = bg;
      g.fillRect(0, 0, 256, 64);
      if (style === 'race') for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#111' : '#f6f6f4'; g.fillRect(i * 8, j * 8, 8, 8); }
      g.strokeStyle = style === 'classic' ? '#c8a040' : style === 'black' ? '#3a3c40' : style === 'sunset' ? '#2a1640' : '#1d2c4a'; g.lineWidth = 4; g.strokeRect(3, 3, 250, 58);
      if (style === 'city' || !style) { g.fillStyle = '#b81c20'; g.font = 'italic 700 13px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Cobalt Bay', 128, 15); }
      g.fillStyle = { city: '#1d2c4a', classic: '#e0b84a', sunset: '#1a0e2a', race: '#0d0d0d', black: '#5a5e64' }[style] || '#1d2c4a';
      g.font = `${style === 'race' ? 900 : 700} ${style === 'city' || !style ? 38 : 44}px "Oswald", "Arial Narrow", Arial, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(text).width, sx = Math.min(1, 220 / Math.max(1, tw));
      g.translate(128 + (style === 'race' ? 10 : 0), style === 'city' || !style ? 38 : 34); g.scale(sx, 1); g.fillText(text, 0, 0);
      g.restore();
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  },
  randomPlate() { const L = 'ABCDEFGHJKLMNPRSTUVWXYZ', D = '0123456789', r = s => s[Math.floor(Math.random() * s.length)]; return r(D) + r(L) + r(L) + r(L) + r(D) + r(D) + r(D); },

  // ---------- putting it on a car ----------
  // the numbers that make a car go, with the performance work in them (a copy that falls back on the type)
  makeType(v, mods) {
    const base = VTYPES[v.type];
    const e = mods.engine || 0, tr = mods.trans || 0, br = mods.brakes || 0, su = mods.susp || 0, st = MOD_STANCE[mods.stance || 0] || MOD_STANCE[0];
    const ty = mods.tyre || 'std', sp = mods.spoiler || 'stock', fr = mods.front || 'stock';
    const plain = !e && !tr && !br && !su && !st.dy && ty === 'std' && sp === 'stock' && fr === 'stock' && (mods.fenders || 'stock') === 'stock';
    if (plain) return base;
    const t = Object.create(base);
    t.tq = base.tq * [1, 1.06, 1.12, 1.18][e];
    t.final = base.final * [1, 1.04, 1.08][tr]; t.shiftUp = [0.2, 0.13, 0.07][tr]; t.shiftDn = [0.12, 0.09, 0.06][tr];
    t.brake = base.brake * [1, 1.08, 1.16, 1.26][br];
    t.hcg = base.hcg * [1, 0.95, 0.9][su] * (st.dy < 0 ? 1 + st.dy * 0.8 : 1 + st.dy * 1.4);
    t.Bf = base.Bf * [1, 1.05, 1.1][su] * (ty === 'low' ? 1.04 : 1); t.Br = base.Br * [1, 1.05, 1.1][su] * (ty === 'low' ? 1.04 : 1);
    t.mu = base.mu * (ty === 'low' ? 1.02 : ty === 'offroad' ? 0.96 : 1) * (mods.fenders === 'wide' ? 1.02 : 1);
    t.df = base.df + ({ lip: 0.03, roof: 0.02, mid: 0.07, gt: 0.14, swan: 0.15 }[sp] || 0) + (fr === 'splitter' || fr === 'canards' ? 0.05 : 0);
    t.drag = base.drag * (st.dy > 0 ? 1.06 : 1) + (sp === 'gt' || sp === 'swan' ? 0.03 : 0);
    t.top = estimateTop(t);
    return t;
  },
  // how much damage gets through (armor), and whether bullets and spikes can pop the tyres
  armorMul(v) { const a = v.mods && v.mods.armor; return a ? [1, 0.8, 0.65, 0.5][a] : 1; },
  // everything at once: call with the car's full set of mods (an empty object takes it back to stock)
  apply(v, mods) {
    mods = mods || {};
    if (v.dead || v.t.moto) return;
    v.mods = mods;
    // paint
    const finish = mods.finish || 'stock', hex = mods.paint || v.color;
    v.color = hex;
    const pm = Mods.paintMat(hex, finish, mods.pearl);
    v.paintMesh.material = pm;
    if (v.turretPaint) { v.turretPaint.material = pm; v.gunPaint.material = pm; }
    if (v.doorGroup && v.doorGroup.children[0]) v.doorGroup.children[0].material = pm;
    // performance (and handling from the body kit and tyres)
    v.t = Mods.makeType(v, mods);
    // the parts
    this.clearParts(v);
    const P = this.build(v, mods), grp = new THREE.Group(), keep = [];
    const add = (geo, mat, shadow, order = 0, parent = grp) => {
      if (!geo) return null;
      geo.userData.orig = geo.attributes.position.array.slice();
      const m = new THREE.Mesh(geo, mat); m.castShadow = !!shadow; m.receiveShadow = true; m.renderOrder = order;
      parent.add(m); keep.push(geo);
      return m;
    };
    const decalMat = Mods.paintMat(mods.paint2 || '#f2f2ee', finish === 'chrome' ? 'gloss' : finish, mods.pearl, true);
    v.modMeshes = {
      paint: add(P.paint, pm, true), trim: add(P.trim, Mats.carTrim, true), chrome: add(P.chrome, Mods.chromeMat(), true),
      carbon: add(P.carbon, Mods.carbonMat(), true), decal: add(P.decal, decalMat, false, 1), tex: add(P.tex, Mods.decalMat(), false, 2),
    };
    // the bits on the driver's door ride with it when it swings open
    const dg = new THREE.Group();
    add(P.decalDoor, decalMat, false, 1, dg); add(P.texDoor, Mods.decalMat(), false, 2, dg);
    v.modDoor = dg.children.length ? dg : null;
    if (v.modDoor) { if (v.doorGroup) { v.modDoor.position.set(-v.model.door.x, 0, -v.model.door.za); v.doorGroup.add(v.modDoor); } else grp.add(v.modDoor); }
    // the light bar's lamps
    if (P.lit) { v.modLitMat = v.modLitMat || new THREE.MeshBasicMaterial({ color: 0x404040 }); add(P.lit, v.modLitMat, false); }
    // plates
    if (mods.plate && mods.plate !== 'stock') {
      const pg = this.plateGeo(v.type);
      if (pg) {
        if (!mods.plateText) mods.plateText = Mods.randomPlate();
        const tex = Mods.plateTex(mods.plate, mods.plateText);
        v.modPlateMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.1, envMap: World.envMap, envMapIntensity: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        const g2 = pg.clone(); add(g2, v.modPlateMat, false, 1);
      }
    }
    v.body.add(grp);
    v.modGroup = grp; v.modGeos = keep;
    // underglow: tubes under the sills, light on the ground
    if (mods.neon) {
      const nm = Mods.neonMat(mods.neon);
      if (P.neon) { const t = new THREE.Mesh(P.neon, nm.userData.tube); grp.add(t); keep.push(P.neon); }
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(v.t.Wd + 1.5, v.t.L + 1.3).rotateX(-Math.PI / 2), nm);
      plane.position.set(0, 0.035, v.t.mo); plane.renderOrder = 3;
      v.group.add(plane); v.neonPlane = plane; keep.push(plane.geometry);
    }
    // wheels and tyres
    const st = MOD_STANCE[mods.stance || 0] || MOD_STANCE[0];
    const rim = mods.rim && mods.rim !== 'stock' ? mods.rim : v.model.rim, tyre = mods.tyre || 'std';
    Vehicles.setWheelKinds(v, rim, tyre);
    if (v.rimCol0 === undefined) v.rimCol0 = v.rimCol !== undefined ? v.rimCol : 0xc9cdd2;
    v.rimCol = mods.rimCol ? (mods.rimCol === 'body' ? C(hex).getHex() : C(mods.rimCol).getHex()) : v.rimCol0;
    v.rimSet = false;
    v.trackOut = mods.fenders === 'wide' ? 0.07 : mods.fenders === 'flares' ? 0.025 : 0;
    v.camber = st.camber || 0;
    v.tyreScale = st.tyre || (tyre === 'offroad' ? 1.04 : 1);
    v.stanceY = (st.dy || 0) + v.t.wr * (v.tyreScale - 1);
    v.smokeCol = mods.smoke ? C(mods.smoke) : null;
    // lights and glass
    const hd = MOD_HEAD.find(h => h.id === (mods.head || 'stock')) || MOD_HEAD[0];
    v.headCol = hd.col; v.tailSmoke = mods.tail === 'smoked';
    v.updateLights(true);
    this.tint(v, mods.tint || 0);
    v.hydro = mods.hydro ? (v.hydro && v.hydro.y !== undefined ? v.hydro : { y: 0, p: 0, r: 0, vy: 0, vp: 0, vr: 0, up: 0 }) : null;
    v.modded = true;
  },
  clearParts(v) {
    if (v.modDoor && v.modDoor.parent) v.modDoor.parent.remove(v.modDoor);
    if (v.modGroup) { v.body.remove(v.modGroup); v.modGroup = null; }
    if (v.neonPlane) { v.group.remove(v.neonPlane); v.neonPlane = null; }
    for (const g of v.modGeos || []) g.dispose();
    if (v.modPlateMat) { if (v.modPlateMat.map) v.modPlateMat.map.dispose(); v.modPlateMat.dispose(); v.modPlateMat = null; }
    v.modGeos = []; v.modMeshes = null; v.modDoor = null;
  },
  // window tint: the glass shader reads the vertex colour as tint (darker = more opaque); never the windscreen
  tint(v, level) {
    const g = v.glassGeo, col = g.attributes.color;
    if (!g.userData.col0) {
      g.userData.col0 = col.array.slice();
      const nrm = g.attributes.normal, pos = g.attributes.position, S = carSurf(v.type), zws0 = S.zOf(S.W.ws[0]) - 0.05;
      const ws = new Uint8Array(col.count);
      for (let i = 0; i < col.count; i++) ws[i] = nrm.getZ(i) > 0.25 && nrm.getY(i) > 0.15 && pos.getZ(i) > zws0 ? 1 : 0;
      g.userData.ws = ws;
    }
    const c0 = g.userData.col0, ws = g.userData.ws, k = [1, 0.62, 0.32, 0.06][level] ?? 1;
    for (let i = 0; i < col.count; i++) { const r = c0[i * 3]; col.array[i * 3] = ws[i] ? r : Math.min(r, k); }
    col.needsUpdate = true;
  },
  // ---------- every frame: underglow by night, hydraulics, the light bar ----------
  update(dt) {
    // (indoors, in a garage, it shows as it would at night)
    const n = Math.max(Time.night || 0, (World.indoor || 0) * 0.85);
    for (const k in ModMats.neon) ModMats.neon[k].opacity = 0.3 + 0.6 * smooth01((n - 0.1) / 0.5);
    const v = Player.vehicle;
    // (V220: not while you're in the hop pit, where the hop-off runs the rams: 10zzzs_lowride.js)
    if (v && v.hydro && Player.state === 'car' && !(typeof Lowride !== 'undefined' && Lowride.hop)) this.hydraulics(v, dt);
  },
  // hydraulics: tap Z to hop, hold it with a direction to lift a corner (the car keeps driving underneath)
  hydraulics(v, dt) {
    const H = v.hydro, S = Input.state, held = Input.keys.has('KeyZ') || !!Input.touch.held.tHydro || !!(Input.padHydro);
    const tap = Input.pressed.has('KeyZ') || Input.touch.tapped.has('tHydro');
    const busy = typeof Garages !== 'undefined' && Garages.session;
    if (tap && !busy) { H.vy += 2.2; Audio.hydro && Audio.hydro(v.x, v.z, 1); }
    let tY = 0, tP = 0, tR = 0;
    // holding it: the body stands up on its rams; push a direction to lean nose, tail or a side up
    if (held && !busy && v.speed < 9) {
      tY = 0.1;
      if (S.moveY > 0.3) tP = -0.1; else if (S.moveY < -0.3) tP = 0.1;
      if (S.moveX > 0.3) tR = -0.09; else if (S.moveX < -0.3) tR = 0.09;
    }
    if (held !== !!H.held) { H.held = held; Audio.hydro && Audio.hydro(v.x, v.z, held ? 0.6 : 0.4); }
    H.vy += (90 * (tY - H.y) - 7 * H.vy) * dt;
    H.y += H.vy * dt;
    if (H.y < -0.04) { H.y = -0.04; if (H.vy < -0.5) H.vy *= -0.35; }
    H.vp += (70 * (tP - H.p) - 9 * H.vp) * dt; H.p += H.vp * dt;
    H.vr += (70 * (tR - H.r) - 9 * H.vr) * dt; H.r += H.vr * dt;
  },
};
