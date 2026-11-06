// ============================================================
// Clothes shops: THRIFT, VINTAGE, SURF SHOP and TAILOR sell clothes piece by piece. At the till press E: a panel
// opens beside you and the camera comes round to look at you. Whatever you move to goes on you to try (a top,
// trousers, shoes, a hat, glasses), each in the shop's colours; Enter buys it and you keep it on. What you've bought
// is your own outfit, kept in the wardrobe at home with the others. Each shop has its own stock and its own prices.
// ============================================================
const CLOTH_COLS = {
  basic: [['White', '#f2efe6'], ['Black', '#16171a'], ['Charcoal', '#3a3d42'], ['Grey', '#8a8d92'], ['Navy', '#1d2433'], ['Royal blue', '#2a4a8a'], ['Sky', '#7aa8d8'], ['Teal', '#1f6a6a'], ['Forest', '#2f5a3a'], ['Olive', '#4a5238'], ['Sand', '#c9b896'], ['Mustard', '#c99a2a'], ['Orange', '#d8742a'], ['Red', '#b8323a'], ['Burgundy', '#5a1a24'], ['Pink', '#d88a9a'], ['Lilac', '#9a8ac8'], ['Brown', '#6b4a32']],
  denim: [['Dark wash', '#1f2a40'], ['Mid wash', '#3a4d6e'], ['Light wash', '#7189a8'], ['Faded', '#9aaac0'], ['Black', '#1c1d22'], ['Grey', '#3d4046']],
  chino: [['Khaki', '#b9ae96'], ['Stone', '#d0c3a6'], ['Navy', '#1d2433'], ['Olive', '#3a4232'], ['Black', '#1a1a1e'], ['Brown', '#6b5a44'], ['Grey', '#7a7d80'], ['White', '#e6e0d4']],
  suit: [['Charcoal', '#23262c'], ['Navy', '#1b2236'], ['Black', '#141416'], ['Mid grey', '#5b5f66'], ['Brown', '#4a3a2c'], ['Cream', '#e6e0d4'], ['Burgundy', '#4a1a22']],
  shoe: [['White', '#e8e6e0'], ['Black', '#1b1b1d'], ['Brown', '#5a3a26'], ['Tan', '#a8784a'], ['Grey', '#5a5f66'], ['Navy', '#2a2f3a'], ['Red', '#a8323a'], ['Green', '#3a5a3a']],
  bright: [['Red', '#d8263a'], ['Blue', '#1f5fb8'], ['Yellow', '#f2c12e'], ['Black', '#1a1a1e'], ['Green', '#2a9a6a'], ['Pink', '#e86a9a'], ['White', '#f2efe6'], ['Purple', '#6a3ab8'], ['Orange', '#ff7a3a'], ['Aqua', '#1aa8c8'], ['Navy', '#2a3a6a']],
  hat: [['Black', '#1a1a1e'], ['White', '#f2efe6'], ['Navy', '#2a3a5a'], ['Red', '#7a1f2a'], ['Green', '#3d5a3a'], ['Gold', '#c8a050'], ['Grey', '#8a8d92'], ['Straw', '#d8c49a']],
};
// (a top's own fields all set at once, so one top never keeps another's sleeves or hood)
const CL_TOP = { collar: false, hoodie: false, jacket: false, jacketCol: undefined, pattern: 0, accent: undefined, long: false, vneck: false, dress: false, hemY: undefined, topEase: undefined, skirtKind: undefined };
// the pieces: what slot, the colour set, a price at an ordinary shop, and the look they put on (in colour c)
const CLOTH_ITEMS = {
  tee: { slot: 'top', name: 'T-shirt', cols: 'basic', price: 18, look: c => ({ ...CL_TOP, shirt: c, topKind: 2, sleeve: 0.22, neck: 0.06 }) },
  vneck: { slot: 'top', name: 'V-neck tee', cols: 'basic', price: 20, look: c => ({ ...CL_TOP, shirt: c, topKind: 2, sleeve: 0.22, neck: 1.35, vneck: true }) },
  tank: { slot: 'top', name: 'Vest', cols: 'basic', price: 14, look: (c, L) => ({ ...CL_TOP, shirt: c, topKind: 2, sleeve: -0.12, neck: L.fem ? 2.3 : 0.25 }) },
  stripe: { slot: 'top', name: 'Striped tee', cols: 'basic', price: 26, look: c => ({ ...CL_TOP, shirt: c === '#f2efe6' ? '#1d2433' : '#f2efe6', accent: c, pattern: 1, topKind: 2, sleeve: 0.22, neck: 0.06 }) },
  print: { slot: 'top', name: 'Graphic tee', cols: 'basic', price: 28, look: c => ({ ...CL_TOP, shirt: c, accent: c === '#16171a' || c === '#1d2433' || c === '#3a3d42' ? '#f2efe6' : '#16171a', pattern: 5, topKind: 2, sleeve: 0.22, neck: 0.06 }) },
  hoodie: { slot: 'top', name: 'Hoodie', cols: 'basic', price: 45, look: c => ({ ...CL_TOP, shirt: c, hoodie: true, topKind: 2, sleeve: 1.02, long: true, neck: 0.06, hemY: 0.9, pattern: 6 }) },
  shirt: { slot: 'top', name: 'Button-up shirt', cols: 'basic', price: 42, look: c => ({ ...CL_TOP, shirt: c, collar: true, topKind: 1, sleeve: 1.02, long: true, neck: 3.08 }) },
  rolled: { slot: 'top', name: 'Shirt, sleeves rolled', cols: 'basic', price: 42, look: c => ({ ...CL_TOP, shirt: c, collar: true, topKind: 1, sleeve: 0.7, neck: 3.12 }) },
  flannel: { slot: 'top', name: 'Check shirt', cols: 'basic', price: 38, look: c => ({ ...CL_TOP, shirt: c, accent: c === '#16171a' ? '#b8323a' : '#16171a', pattern: 3, collar: true, topKind: 1, sleeve: 1.02, long: true, neck: 3.08 }) },
  polo: { slot: 'top', name: 'Polo', cols: 'basic', price: 34, look: c => ({ ...CL_TOP, shirt: c, collar: true, topKind: 2, sleeve: 0.22, neck: 3.12 }) },
  hawaii: { slot: 'top', name: 'Open beach shirt', cols: 'bright', price: 36, look: c => ({ ...CL_TOP, shirt: c, accent: '#e9e2d0', pattern: 1, collar: true, topKind: 1, sleeve: 0.22, neck: 3.35 }) },
  blouse: { slot: 'top', name: 'Blouse', cols: 'basic', price: 40, fem: true, look: c => ({ ...CL_TOP, shirt: c, topKind: 3, sleeve: 0.22, neck: 2.3 }) },
  jacket: { slot: 'top', name: 'Jacket over a tee', cols: 'suit', price: 140, look: c => ({ ...CL_TOP, jacket: true, jacketCol: c, shirt: c === '#e6e0d4' ? '#2a2b2f' : '#f2efe6', topKind: 2, long: true, neck: 0.06 }) },
  leather: { slot: 'top', name: 'Leather jacket', cols: 'shoe', price: 220, look: c => ({ ...CL_TOP, jacket: true, jacketCol: c, shirt: '#2a2b2f', topKind: 2, long: true, neck: 0.06 }) },
  suit: { slot: 'top', name: 'Suit, shirt and tie-free', cols: 'suit', price: 650, set: true, look: c => ({ ...CL_TOP, jacket: true, jacketCol: c, shirt: '#f2f0ea', collar: true, neck: 3.08, topKind: 1, hemY: 1.0, long: true, pants: c, bottomKind: 1, shorts: false, looseShorts: false, skirt: null, pantLen: undefined, straight: true, shoe: 'dress', shoes: '#141414', sole: '#141414', belt: '#141414' }) },
  dress: { slot: 'top', name: 'Dress', cols: 'basic', price: 70, fem: true, set: true, look: c => ({ ...CL_TOP, dress: true, skirt: 'knee', shirt: c, topKind: 2, sleeve: -0.12, neck: 2.35, hemY: 0.9, pantLen: -1, skirtKind: 2, shorts: false }) },
  jeans: { slot: 'bottom', name: 'Jeans', cols: 'denim', price: 40, look: c => ({ pants: c, bottomKind: 0, shorts: false, looseShorts: false, skirt: null, dress: false, pantLen: undefined, straight: true }) },
  skinny: { slot: 'bottom', name: 'Slim jeans', cols: 'denim', price: 44, look: c => ({ pants: c, bottomKind: 0, shorts: false, looseShorts: false, skirt: null, dress: false, pantLen: undefined, straight: false }) },
  chinos: { slot: 'bottom', name: 'Chinos', cols: 'chino', price: 38, look: c => ({ pants: c, bottomKind: 1, shorts: false, looseShorts: false, skirt: null, dress: false, pantLen: undefined, straight: true }) },
  joggers: { slot: 'bottom', name: 'Joggers', cols: 'basic', price: 30, look: c => ({ pants: c, bottomKind: 2, shorts: false, looseShorts: false, skirt: null, dress: false, pantLen: undefined, straight: false }) },
  shorts: { slot: 'bottom', name: 'Shorts', cols: 'chino', price: 26, look: c => ({ pants: c, bottomKind: 1, shorts: true, looseShorts: true, skirt: null, dress: false, pantLen: undefined, straight: false }) },
  cutoffs: { slot: 'bottom', name: 'Denim shorts', cols: 'denim', price: 28, look: c => ({ pants: c, bottomKind: 0, shorts: true, looseShorts: false, skirt: null, dress: false, pantLen: undefined, straight: false }) },
  board: { slot: 'bottom', name: 'Board shorts', cols: 'bright', price: 34, look: c => ({ pants: c, bottomKind: 1, shorts: true, looseShorts: true, skirt: null, dress: false, pantLen: 0.34, straight: false }) },
  trousers: { slot: 'bottom', name: 'Tailored trousers', cols: 'suit', price: 160, look: c => ({ pants: c, bottomKind: 1, shorts: false, looseShorts: false, skirt: null, dress: false, pantLen: undefined, straight: true }) },
  skirt: { slot: 'bottom', name: 'Skirt', cols: 'basic', price: 36, fem: true, look: c => ({ skirt: 'knee', skirtCol: c, pantLen: -1, hemY: 1.0, dress: false, shorts: false }) },
  mini: { slot: 'bottom', name: 'Mini skirt', cols: 'basic', price: 34, fem: true, look: c => ({ skirt: 'mini', skirtCol: c, pantLen: -1, hemY: 1.0, dress: false, shorts: false }) },
  sneakers: { slot: 'shoes', name: 'Sneakers', cols: 'shoe', price: 60, look: c => ({ shoe: 'sneaker', shoes: c, sole: c === '#1b1b1d' ? '#1a1a1a' : '#f2f0ea' }) },
  boots: { slot: 'shoes', name: 'Boots', cols: 'shoe', price: 90, look: c => ({ shoe: 'boot', shoes: c, sole: '#1a1a1a' }) },
  dressShoes: { slot: 'shoes', name: 'Dress shoes', cols: 'shoe', price: 140, look: c => ({ shoe: 'dress', shoes: c, sole: c === '#1b1b1d' ? '#141414' : '#3a2a20' }) },
  flats: { slot: 'shoes', name: 'Flats', cols: 'shoe', price: 45, fem: true, look: c => ({ shoe: 'flat', shoes: c, sole: '#1a1a1a' }) },
  cap: { slot: 'hat', name: 'Ball cap', cols: 'hat', price: 22, look: c => ({ hat: 'cap', hatCol: c }) },
  beanie: { slot: 'hat', name: 'Beanie', cols: 'hat', price: 18, look: c => ({ hat: 'beanie', hatCol: c }) },
  sunhat: { slot: 'hat', name: 'Sun hat', cols: 'hat', price: 30, fem: true, look: c => ({ hat: 'sunhat', hatCol: c }) },
  noHat: { slot: 'hat', name: 'No hat', price: 0, none: true, look: () => ({ hat: false }) },
  shades: { slot: 'glasses', name: 'Sunglasses', price: 35, look: () => ({ glasses: true }) },
  noShades: { slot: 'glasses', name: 'No glasses', price: 0, none: true, look: () => ({ glasses: false }) },
};
// each shop: a line under its name, what it costs there against an ordinary shop, and what it sells
const CLOTH_SHOPS = {
  THRIFT: { tag: 'Secondhand, washed, cheap', k: 0.45, stock: ['tee', 'vneck', 'tank', 'stripe', 'print', 'hoodie', 'flannel', 'shirt', 'blouse', 'dress', 'jeans', 'chinos', 'joggers', 'shorts', 'cutoffs', 'skirt', 'sneakers', 'boots', 'flats', 'cap', 'beanie', 'noHat', 'shades', 'noShades'] },
  VINTAGE: { tag: 'Good old denim, checks and stripes', k: 1.0, stock: ['tee', 'stripe', 'print', 'flannel', 'rolled', 'polo', 'blouse', 'leather', 'dress', 'jeans', 'skinny', 'chinos', 'cutoffs', 'mini', 'skirt', 'boots', 'sneakers', 'cap', 'beanie', 'noHat', 'shades', 'noShades'] },
  'SURF SHOP': { tag: 'For the sand and the boardwalk', k: 1.1, stock: ['tee', 'tank', 'print', 'hawaii', 'hoodie', 'board', 'shorts', 'cutoffs', 'mini', 'sneakers', 'flats', 'cap', 'sunhat', 'noHat', 'shades', 'noShades'] },
  TAILOR: { tag: 'Cut to fit, priced to match', k: 2.6, stock: ['suit', 'jacket', 'shirt', 'rolled', 'polo', 'blouse', 'dress', 'trousers', 'chinos', 'skirt', 'dressShoes', 'boots', 'flats', 'noHat', 'shades', 'noShades'] },
};
const CLOTH_SLOTS = [['top', 'Tops'], ['bottom', 'Trousers, shorts and skirts'], ['shoes', 'Shoes'], ['hat', 'Hats'], ['glasses', 'Glasses']];

// ---------- the jewellers: chains, pendants, watches, earrings (07f_jewels.js draws them) ----------
// each piece: the metals it comes in, and its price in each (the first is the one on the shelf card)
const metalOf = hex => Math.max(0, METALS.findIndex(m => m[1] === hex));
const JEWEL_ITEMS = {
  fineChain: { slot: 'chain', name: 'Fine chain', metals: [0, 1, 2, 3, 6], prices: [420, 460, 420, 95, 640], look: c => ({ chain: 1, chainMetal: metalOf(c) }) },
  ropeChain: { slot: 'chain', name: 'Rope chain', metals: [0, 1, 2, 3], prices: [2400, 2650, 2400, 380], look: c => ({ chain: 2, chainMetal: metalOf(c) }) },
  cuban: { slot: 'chain', name: 'Cuban link', metals: [0, 1, 2, 3], prices: [9800, 10800, 9800, 1450], look: c => ({ chain: 3, chainMetal: metalOf(c) }) },
  icedCuban: { slot: 'chain', name: 'Iced-out Cuban', metals: [0, 1, 2], prices: [48000, 52000, 48000], look: c => ({ chain: 4, chainMetal: metalOf(c) }) },
  noChain: { slot: 'chain', name: 'No chain', price: 0, none: true, look: () => ({ chain: 0, pendant: 0 }) },
  // (a pendant goes on the chain you have on, or comes on a fine chain of its own metal)
  cross: { slot: 'pendant', name: 'Cross', metals: [0, 1, 2, 3], prices: [650, 700, 650, 140], look: (c, L) => ({ pendant: 1, pendantMetal: metalOf(c), chain: L.chain || 1, chainMetal: L.chain ? L.chainMetal | 0 : metalOf(c) }) },
  medallion: { slot: 'pendant', name: 'Medallion', metals: [0, 1, 2, 3], prices: [3200, 3500, 3200, 420], look: (c, L) => ({ pendant: 2, pendantMetal: metalOf(c), chain: L.chain || 1, chainMetal: L.chain ? L.chainMetal | 0 : metalOf(c) }) },
  dogTag: { slot: 'pendant', name: 'Dog tag', metals: [3, 4, 0], prices: [90, 60, 900], look: (c, L) => ({ pendant: 3, pendantMetal: metalOf(c), chain: L.chain || 1, chainMetal: L.chain ? L.chainMetal | 0 : metalOf(c) }) },
  noPendant: { slot: 'pendant', name: 'No pendant', price: 0, none: true, look: () => ({ pendant: 0 }) },
  sportWatch: { slot: 'watch', name: 'Sport watch', metals: [5], prices: [120], look: () => ({ watch: 1, watchMetal: 5, strap: 3 }) },
  diver: { slot: 'watch', name: 'Diver', metals: [4, 0, 1], prices: [7800, 34000, 36500], look: c => ({ watch: 2, watchMetal: metalOf(c), strap: 0 }) },
  chrono: { slot: 'watch', name: 'Chronograph', metals: [4, 0, 2], prices: [14500, 42000, 42000], look: c => ({ watch: 3, watchMetal: metalOf(c), strap: 0 }) },
  dressWatch: { slot: 'watch', name: 'Dress watch on leather', metals: [0, 2, 1, 6], prices: [21000, 21000, 23500, 38000], look: c => ({ watch: 4, watchMetal: metalOf(c), strap: 2 }) },
  icedWatch: { slot: 'watch', name: 'Iced-out watch', metals: [0, 1, 2], prices: [95000, 99000, 95000], look: c => ({ watch: 5, watchMetal: metalOf(c), strap: 0 }) },
  tourbillon: { slot: 'watch', name: 'Tourbillon', metals: [6, 2], prices: [240000, 215000], look: c => ({ watch: 6, watchMetal: metalOf(c), strap: 1 }) },
  noWatch: { slot: 'watch', name: 'No watch', price: 0, none: true, look: () => ({ watch: 0 }) },
  studs: { slot: 'ears', name: 'Studs', metals: [0, 1, 2, 3], prices: [280, 310, 280, 60], look: c => ({ ears: 1, earMetal: metalOf(c) }) },
  diamondStuds: { slot: 'ears', name: 'Diamond studs', metals: [1, 0, 6], prices: [5600, 5600, 6800], look: c => ({ ears: 2, earMetal: metalOf(c) }) },
  noEars: { slot: 'ears', name: 'No earrings', price: 0, none: true, look: () => ({ ears: 0 }) },
};
for (const [id, it] of Object.entries(JEWEL_ITEMS)) { it.jewel = true; if (it.metals) { it.price = it.prices[0]; it.cols = 'metal:' + id; } CLOTH_ITEMS[id] = it; }
const JEWEL_SLOTS = [['chain', 'Chains'], ['pendant', 'Pendants'], ['watch', 'Watches'], ['ears', 'Earrings']];
CLOTH_SHOPS.JEWELRY = { tag: 'Gold, diamonds and fine watches', k: 1, jewels: true, title: 'Jewellery', slots: JEWEL_SLOTS, stock: Object.keys(JEWEL_ITEMS) };

const _ofV = new THREE.Vector3();
const Outfitter = {
  session: null,
  init() {
    this.el = { box: $('clothShop'), name: $('clName'), sub: $('clSub'), car: $('clCar'), cash: $('clCash'), rows: $('clRows'), info: $('clInfo'), keys: $('clKeys'), back: $('clBack'), crumb: $('clCrumb') };
    if (this.el.back) this.el.back.onclick = () => this.back();
    if (this.el.box) this.el.box.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  },
  shopOf(s) { return CLOTH_SHOPS[s && s.name] || CLOTH_SHOPS.THRIFT; },
  slotsOf(S) { return S.shop.slots || CLOTH_SLOTS; },
  // a piece's colours (or metals), as [name, swatch]
  colsOf(it) { return it.metals ? it.metals.map(i => [METALS[i][0], METALS[i][1]]) : it.cols ? CLOTH_COLS[it.cols] : null; },
  // its price here (a jewel by its metal: the first one's if none is given; nothing for one you already own)
  price(id, S, col) {
    const it = CLOTH_ITEMS[id];
    if (it.none) return 0;
    if (it.metals) { if (col && this.owned(id, col)) return 0; const k = col ? Math.max(0, it.metals.indexOf(metalOf(col))) : 0; return it.prices[k]; }
    return Math.max(5, Math.round(it.price * S.shop.k / 5) * 5);
  },
  owned(id, col) { const J = Save.d.home.jewels; return !!(J && J[id + ':' + metalOf(col)]); },
  // what you have on, as the patch your own outfit is made of: your own if you have one on, else the outfit's
  baseLook() {
    const H = Save.d.home;
    if (H.outfit === 'mine' && H.mine) return Object.assign({}, H.mine);
    const o = OUTFITS[H.outfit | 0] || OUTFITS[0];
    return Object.assign({}, o.look);
  },
  // the player dressed in base + patch (the haircut and the ink stay theirs)
  dress(patch, over) {
    const L = fillLook(Object.assign({}, LOOK_PLAYER, this.session.base, patch || {}, Save.d.home.style || {}, over || {}));
    if (Player.slot >= 0) Humans.release(Player.slot);
    Player.look = L;
    Player.slot = Humans.alloc(L);
    if (!patch && !over) this.session.worn = L;
  },
  // ---------- the panel ----------
  open(shopRec) {
    if (this.session || Player.vehicle) return;
    const shop = this.shopOf(shopRec);
    const fem = !!(Player.look && Player.look.fem);
    const stock = shop.stock.filter(id => !CLOTH_ITEMS[id].fem || fem);
    const S = this.session = { shopRec, shop, name: (shopRec && shopRec.name) || 'THRIFT', stock, base: this.baseLook(), worn: Player.look || {}, view: 'slots', slot: null, item: null, sel: 0, t: 0, cam: null, tried: null };
    Input.releasePointer();
    document.body.classList.add('tuning');
    this.el.box.hidden = false;
    // out by the fitting room, facing the shop; the camera out in the aisle where nothing's in the way
    this.stage(S);
    const H = S.home;
    S.cam = { yaw: H ? H.a : Player.h + 0.45, pitch: 0.1, dist: H ? Math.min(2.3, H.c - 0.1) : 2.3, look: [Player.x, Player.y + 1.15, Player.z] };
    Audio.ui();
    this.render();
  },
  close() {
    const S = this.session; if (!S) return;
    // (back into what you came in wearing, plus whatever you bought)
    if (S.tried) this.dress(null);
    this.session = null;
    this.el.box.hidden = true;
    document.body.classList.remove('tuning');
    if (camera.view && camera.view.enabled) camera.clearViewOffset();
    if (Player.anim.over === POSES.checkWatch) { Player.anim.over = null; Player.anim.overW = 0; }
    // (back at the till)
    const F = S.from;
    if (F && !Player.vehicle && Player.health > 0 && Interiors.inside === S.shopRec) Player.place(F.x, F.z, F.h, F.y);
    CameraRig.yaw = Player.h + Math.PI; CameraRig.lookT = 9;
    Input.focusGame();
  },
  // ---------- where you stand to try things on, and where the camera can stand to see you ----------
  // (the shop's own floor plan: the rails, the counter, the people; local x along the front, z out to the street)
  plan(S) {
    const s = S.shopRec, rec = s && Interiors.built.get(s.id), f = rec && rec.fit;
    if (!f || !f.blocks) return null;
    const T = s.W, O = rec.toW(0, 0);
    return {
      f, rec, W: s.ru1 - s.ru0, D: s.D, out: Math.atan2(T.nx, T.nz),
      toL: (x, z) => [(x - O[0]) * T.tx + (z - O[1]) * T.tz, (x - O[0]) * T.nx + (z - O[1]) * T.nz],
      dirL: a => [Math.sin(a) * T.tx + Math.cos(a) * T.tz, Math.sin(a) * T.nx + Math.cos(a) * T.nz],
    };
  },
  // how far the camera can go from you at this heading before a rail, the counter, someone standing or a wall
  clear(S, yaw, max = 3) {
    const P = S.plan; if (!P) return max;
    const [px, pz] = P.toL(Player.x, Player.z), [dx, dz] = P.dirL(yaw), m = 0.3, g = 0.12;
    for (let t = 0.4; t <= max; t += 0.05) {
      const x = px + dx * t, z = pz + dz * t;
      if (x < m || x > P.W - m || z < -P.D + m || z > -m) return t - 0.05;
      for (const b of P.f.blocks) if (x > b[0] - g && x < b[1] + g && z > b[2] - g && z < b[3] + g) return t - 0.05;
    }
    return max;
  },
  stage(S) {
    S.from = { x: Player.x, z: Player.z, h: Player.h, y: Player.y };
    const P = S.plan = this.plan(S);
    if (!P) return;
    const fit = P.f.fitting;
    if (fit) { const [wx, wz] = P.rec.toW(fit.x, fit.z); Player.place(wx, wz, Player.h, Player.y); }
    // the heading with the most room, as near as it can be to looking back into the shop from its front
    let best = null;
    for (let k = -36; k < 36; k++) {
      const a = P.out + k * (Math.PI / 36), c = this.clear(S, a), sc = Math.min(c, 2.4) - 0.3 * Math.abs(wrapAngle(a - P.out));
      if (!best || sc > best.sc) best = { a, c, sc };
    }
    S.home = best;
    // (you turn to it, a little to one side: the front-quarter look)
    Player.h = best.a - 0.45;
  },
  back() {
    const S = this.session; if (!S) return;
    if (S.view === 'colour') { S.view = 'items'; S.sel = Math.max(0, this.rows().findIndex(r => r.id === S.item)); this.untry(); this.render(); Audio.ui(); return; }
    if (S.view === 'items') { S.view = 'slots'; S.sel = Math.max(0, this.slotsOf(S).findIndex(s => s[0] === S.slot)); this.untry(); this.render(); Audio.ui(); return; }
    this.close();
  },
  untry() { const S = this.session; if (S && S.tried) { S.tried = null; this.dress(null); } },
  tick(dt) {
    const S = this.session;
    S.t += dt;
    // (looking at a watch: the left wrist comes up)
    const a = Player.anim;
    if (S.slot === 'watch' && S.view !== 'slots') { a.over = POSES.checkWatch; a.overW = damp(a.overW || 0, 1, 5, dt); }
    else if (a.over === POSES.checkWatch) { a.overW = damp(a.overW || 0, 0, 6, dt); if (a.overW < 0.02) { a.over = null; a.overW = 0; } }
    if (S.pend && (S.pendT -= dt) <= 0) { const p = S.pend; S.pend = null; this.tryOn(p.id, p.col); }
    if ((S.cashT = (S.cashT || 0) - dt) <= 0) { S.cashT = 0.25; if (this.el.cash) this.el.cash.textContent = fmtMoney(Money.total()); }
    if (Player.state !== 'foot' || Game.over || !Interiors.inside) this.close();
  },
  tryOn(id, col) {
    const S = this.session; if (!S) return;
    const it = CLOTH_ITEMS[id];
    S.tried = { id, col };
    const p = it.look(col, S.worn || {});
    if (it.jewel) this.dress(null, p); else this.dress(p);
  },
  // the colour of something you have on, if it's this piece (to start its colours where you are)
  wearing(id) {
    const it = CLOTH_ITEMS[id], B = this.session.worn, cols = this.colsOf(it);
    if (!cols) return null;
    // (unset, false and zero all count as "not this")
    const eq = (a, b) => a === b || (!a && !b);
    for (const [, hex] of cols) { const p = it.look(hex, B); if (Object.keys(p).every(k => p[k] === undefined || eq(B[k], p[k]))) return hex; }
    return null;
  },
  rows() {
    const S = this.session, R = [];
    if (S.view === 'slots') {
      for (const [slot, name] of this.slotsOf(S)) { const n = S.stock.filter(id => CLOTH_ITEMS[id].slot === slot && !CLOTH_ITEMS[id].none).length; if (n || slot === 'glasses' || S.shop.jewels) R.push({ name, slot, right: n ? `${n}` : '', sub: true, act: () => { S.view = 'items'; S.slot = slot; S.sel = 0; this.render(); this.hoverTry(); } }); }
      R.push({ name: 'Leave', leave: true, act: () => this.close() });
    } else if (S.view === 'items') {
      for (const id of S.stock) {
        const it = CLOTH_ITEMS[id]; if (it.slot !== S.slot) continue;
        const on = it.none ? this.isNone(id) : this.wearing(id) !== null;
        const cols = this.colsOf(it), many = !!cols && cols.length > 1;
        // (a jewel: what the cheapest metal you don't have yet costs, or yours if you have them all)
        const ps = it.metals ? cols.map(c => this.price(id, S, c[1])).filter(p => p > 0) : null;
        const right = it.none ? (on ? 'On' : '') : !ps ? fmtMoney(this.price(id, S)) : !ps.length ? 'Yours' : (many ? 'from ' : '') + fmtMoney(Math.min(...ps));
        R.push({ id, name: it.name, right, on, sub: many, act: () => { if (many) { S.view = 'colour'; S.item = id; const w = this.wearing(id); S.sel = Math.max(0, cols.findIndex(c => c[1] === w)); this.render(); this.hoverTry(); } else this.buy(id, cols ? cols[0][1] : null); } });
      }
    } else {
      const it = CLOTH_ITEMS[S.item];
      for (const [n, hex] of this.colsOf(it)) R.push({ name: n, sw: hex, act: () => this.buy(S.item, hex) });
    }
    return R;
  },
  isNone(id) { const it = CLOTH_ITEMS[id], p = it.look(), B = this.session.worn; return Object.keys(p).every(k => !!B[k] === !!p[k]); },
  // the row moved to goes on (a piece in its colour, or its first colour from the list of pieces)
  hoverTry() {
    const S = this.session; if (!S) return;
    const r = this.rows()[S.sel];
    if (S.view === 'colour' && r) { S.pend = { id: S.item, col: r.sw }; S.pendT = 0.08; }
    else if (S.view === 'items' && r && r.id) { const it = CLOTH_ITEMS[r.id], cols = this.colsOf(it); S.pend = { id: r.id, col: cols ? this.wearing(r.id) || cols[0][1] : null }; S.pendT = 0.12; }
  },
  render() {
    const S = this.session, e = this.el; if (!S || !e.box) return;
    const R = this.rows();
    S.sel = clamp(S.sel, 0, R.length - 1);
    e.name.textContent = S.name;
    e.sub.textContent = S.shop.tag;
    const title = S.shop.title || 'Clothes', slotName = (this.slotsOf(S).find(s => s[0] === S.slot) || ['', ''])[1];
    e.car.textContent = S.view === 'slots' ? title : slotName;
    e.cash.textContent = fmtMoney(Money.total());
    e.crumb.querySelector('span').textContent = S.view === 'slots' ? title : S.view === 'items' ? slotName : CLOTH_ITEMS[S.item].name;
    e.back.textContent = S.view === 'slots' ? '‹ Leave' : '‹ Back';
    e.rows.innerHTML = '';
    if (S.view === 'colour') {
      const grid = document.createElement('div'); grid.className = 'msGrid' + (CLOTH_ITEMS[S.item].metals ? ' metals' : ''); grid.style.gridTemplateColumns = 'repeat(6, 1fr)';
      const w = this.wearing(S.item);
      R.forEach((r, i) => { const c = document.createElement('div'); c.className = 'msSw' + (i === S.sel ? ' sel' : '') + (r.sw === w ? ' fit' : ''); c.style.background = r.sw; c.title = r.name; c.onmouseenter = () => this.hover(i); c.onclick = () => { this.hover(i); r.act(); }; grid.append(c); });
      e.rows.append(grid);
    } else {
      R.forEach((r, i) => {
        const row = document.createElement('div'); row.className = 'msRow' + (i === S.sel ? ' sel' : '') + (r.leave ? ' leave' : '') + (r.on ? ' fit' : '');
        const sw = document.createElement('i'); sw.className = 'nosw';
        const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = r.name;
        const pr = document.createElement('span'); pr.className = 'p'; pr.textContent = r.right || '';
        if (r.sub) { const a = document.createElement('span'); a.className = 'arrow'; a.textContent = '›'; pr.append(a); }
        row.append(sw, nm, pr);
        row.onmouseenter = () => this.hover(i); row.onclick = () => { this.hover(i); r.act(); };
        e.rows.append(row);
      });
    }
    e.keys.innerHTML = S.view === 'colour' ? '<span><span class="key">↑↓←→</span> try on</span><span><span class="key">Enter</span> buy</span><span><span class="key">Esc</span> back</span>' : `<span><span class="key">↑↓</span> ${S.view === 'items' ? 'try on' : 'choose'}</span><span><span class="key">Enter</span> go</span><span><span class="key">Esc</span> ${S.view === 'slots' ? 'leave' : 'back'}</span><span>drag: look round</span>`;
    this.renderInfo();
  },
  hover(i) {
    const S = this.session; if (!S || S.sel === i) return;
    S.sel = i;
    const kids = S.view === 'colour' ? this.el.rows.querySelector('.msGrid').children : this.el.rows.querySelectorAll('.msRow');
    for (let k = 0; k < kids.length; k++) kids[k].classList.toggle('sel', k === i);
    this.hoverTry();
    this.renderInfo();
  },
  move(d) {
    const S = this.session, n = this.rows().length, s = clamp(S.sel + d, 0, n - 1);
    if (s !== S.sel) { this.hover(s); Audio.click(0.35, 1.6); const k = S.view === 'colour' ? this.el.rows.querySelector('.msGrid').children[s] : this.el.rows.querySelectorAll('.msRow')[s]; if (k && k.scrollIntoView) k.scrollIntoView({ block: 'nearest' }); }
  },
  renderInfo() {
    const S = this.session, e = this.el; if (!S || !e.info) return;
    const R = this.rows(), r = R[S.sel], f = S.flash && performance.now() - S.flash.t < 3200 ? S.flash : null;
    let h = '';
    if (f) h = `<div class="${f.cls}">${f.text}</div>`;
    else if (S.view === 'colour' && r) {
      const it = CLOTH_ITEMS[S.item], own = it.metals && this.owned(S.item, r.sw);
      h = `<div>${it.name} in ${r.name.toLowerCase()} · ${own ? 'yours' : fmtMoney(this.price(S.item, S, r.sw))}</div><div class="d">${own ? 'Already yours: it goes on for nothing' : it.set ? 'The whole set: it goes on in place of what you have on' : it.jewel ? 'Paid from your account; it stays on you whatever you wear' : 'Paid from your account; you keep it on'}</div>`;
    }
    else if (S.view === 'items' && r) h = `<div>${r.name}</div><div class="d">${r.on ? 'You have one on' : 'On you now, to see how it looks'}</div>`;
    else if (r && r.slot) h = `<div>${r.name}</div><div class="d">${S.shop.jewels ? 'What you buy stays on you through any change of clothes' : 'What you buy becomes your own outfit, in the wardrobe at home'}</div>`;
    else if (r) h = `<div>${r.name}</div>`;
    e.info.innerHTML = h;
    if (f) { clearTimeout(this._fT); this._fT = setTimeout(() => { if (this.session) this.renderInfo(); }, 3300); }
  },
  flash(text, cls) { const S = this.session; if (!S) return; S.flash = { text, cls, t: performance.now() }; this.renderInfo(); },
  // ---------- buying: the piece becomes part of your own outfit, and you keep it on ----------
  buy(id, col) {
    const S = this.session, it = CLOTH_ITEMS[id], p = this.price(id, S, col);
    if (p > 0 && !Money.can(p)) { this.flash(`Not enough in your account (${fmtMoney(p)})`, 'bad'); Audio.dry(); return; }
    if (p > 0) Money.pay(p);
    const H = Save.d.home;
    if (it.jewel) {
      // (jewellery is yours whatever you wear: it goes with the haircut and the ink, and you can put it back on for nothing)
      H.style = Object.assign({}, H.style, it.look(col, S.worn || {}));
      if (it.metals) { H.jewels = H.jewels || {}; H.jewels[id + ':' + metalOf(col)] = true; if (Save.d.hotJ) delete Save.d.hotJ[id + ':' + metalOf(col)]; }
      // (a pendant bought with no chain on comes on a fine chain of its own, and that's yours too)
      if (it.slot === 'pendant' && !(S.worn && S.worn.chain)) H.jewels['fineChain:' + metalOf(col)] = true;
      if (p > 0) Save.d.stats.jewelsBought = (Save.d.stats.jewelsBought || 0) + 1;
    } else {
      S.base = Object.assign({}, S.base, it.look(col, S.worn || {}));
      H.mine = Object.assign({}, S.base);
      H.outfit = 'mine';
      Laundry.clean('mine');   // (new clothes, fresh from the shop)
      Save.d.stats.clothesBought = (Save.d.stats.clothesBought || 0) + 1;
    }
    S.tried = null;
    this.dress(null);
    Save.write();
    if (p > 0) Audio.cash(); else Audio.ui();
    const cn = col ? (this.colsOf(it).find(c => c[1] === col) || [''])[0].toLowerCase() : '';
    this.flash(p > 0 ? `${it.name}${cn ? ', ' + cn : ''}: ${fmtMoney(p)}. ${it.jewel ? 'Yours to keep.' : 'You keep it on.'}` : `${it.name}${cn && !it.none ? ', ' + cn : ''}.`, 'ok');
    if (S.view === 'colour') { S.view = 'items'; S.sel = Math.max(0, this.rows().findIndex(r => r.id === id)); }
    this.render();
  },
  // (standing still while the panel's open: the keys work the menu)
  scrub(s) {
    if (!this.session) return;
    s.moveX = s.moveY = 0; s.sprint = false; s.jumpPressed = false; s.attackPressed = s.kickPressed = s.fire = s.firePressed = s.aim = false;
    s.grenadePressed = s.reloadPressed = s.coverPressed = s.crouchPressed = s.enterPressed = s.wheelHeld = s.focusPressed = s.maskPressed = false;
    s.weaponDelta = 0; s.weaponSlot = -1;
  },
  key(code, e) {
    const S = this.session; if (!S) return false;
    const grid = S.view === 'colour' ? 6 : 0;
    if (code === 'Escape' || code === 'Backspace') { this.back(); return true; }
    if (code === 'ArrowUp' || code === 'KeyW') { this.move(grid ? -grid : -1); return true; }
    if (code === 'ArrowDown' || code === 'KeyS') { this.move(grid ? grid : 1); return true; }
    if (grid && (code === 'ArrowLeft' || code === 'KeyA')) { this.move(-1); return true; }
    if (grid && (code === 'ArrowRight' || code === 'KeyD')) { this.move(1); return true; }
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'KeyE') { if (!e || !e.repeat) { const r = this.rows()[S.sel]; if (r) r.act(); } return true; }
    return code !== 'KeyP';
  },
  // ---------- the camera: round you, beside the panel, inside the shop ----------
  camera(dt) {
    const S = this.session; if (!S) return false;
    const C = S.cam;
    const mx = Input.mdx, my = Input.mdy;
    if (Math.abs(mx) + Math.abs(my) > 0.3) { C.yaw -= mx * 0.0045; C.pitch = clamp(C.pitch + my * 0.0035, -0.15, 0.7); C.free = 1; }
    // (to your front-quarter; low for shoes, in close for a hat or glasses, closer still for jewellery: the ears
    // from the side, the watch on the wrist you hold up to look at it)
    // (never further than the room allows at this heading: no rail or counter between the camera and you)
    const sl = S.view === 'slots' ? null : S.slot, room = this.clear(S, C.yaw) - 0.1;
    const near = sl === 'hat' || sl === 'glasses' ? 1.5 : sl === 'chain' || sl === 'pendant' ? 1.0 : sl === 'watch' ? 0.8 : sl === 'ears' ? 0.7 : 2.3;
    if (!C.free) { C.yaw = dampAngle(C.yaw, Player.h + (sl === 'ears' ? 1.25 : sl === 'watch' ? 0.7 : 0.45), 2.2, dt); C.pitch = damp(C.pitch, sl === 'shoes' ? 0.32 : sl === 'watch' ? 0.3 : 0.1, 2.2, dt); }
    C.dist = damp(C.dist, clamp(near, 0.6, Math.max(0.6, room)), C.dist > room ? 9 : 2.2, dt);
    let lk;
    if (sl === 'watch' && Player.rig) { Player.rig.jp(J_WRL, _ofV); lk = [_ofV.x, _ofV.y, _ofV.z]; }
    else lk = [Player.x, Player.y + (sl === 'shoes' ? 0.45 : sl === 'bottom' ? 0.9 : sl === 'hat' || sl === 'glasses' ? 1.55 : sl === 'chain' || sl === 'pendant' ? 1.36 : sl === 'ears' ? 1.6 : 1.15), Player.z];
    for (let i = 0; i < 3; i++) C.look[i] = damp(C.look[i], lk[i], 4, dt);
    const cp = Math.cos(C.pitch);
    camera.position.set(C.look[0] + Math.sin(C.yaw) * cp * C.dist, C.look[1] + Math.sin(C.pitch) * C.dist, C.look[2] + Math.cos(C.yaw) * cp * C.dist);
    Interiors.clampCamera(camera);
    camera.lookAt(C.look[0], C.look[1], C.look[2]);
    const W = renderer.domElement.clientWidth || innerWidth, Hh = renderer.domElement.clientHeight || innerHeight;
    const pr = this.el.box && !this.el.box.hidden ? this.el.box.getBoundingClientRect().right : 0;
    S.shift = damp(S.shift || 0, Math.min(pr, W * 0.45) * 0.5, 5, dt);
    if (S.shift > 0.5) camera.setViewOffset(W, Hh, -S.shift, 0, W, Hh);
    const fov = 50;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = damp(camera.fov, fov, 3, dt); camera.updateProjectionMatrix(); FX.resize(); }
    CameraRig.tx = C.look[0]; CameraRig.ty = C.look[1]; CameraRig.tz = C.look[2];
    return true;
  },
  update(dt) {
    if (this.session) this.tick(dt);
    // (the lights come up by the fitting room while you try things on)
    const st = this.session ? 1 : 0;
    if (st || World.studio) World.studio = Math.abs((World.studio || 0) - st) < 0.002 ? st : damp(World.studio || 0, st, 3, dt);
  },
};
