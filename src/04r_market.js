// ============================================================
// Harbor Fresh, drawn (02p_market.js has where everything is). Outside: a long low box in tan stucco over a block
// base, the dark green entrance tower with the name across it, the glass vestibule and its sliding doors, a metal
// canopy along the shop windows, the ice chest and the propane cage, bollards, the cart corral out in the lot.
// Inside, under an open dark ceiling hung with long lights: a polished tile floor (warm planks under the produce),
// gondolas of shelving stocked from a painted atlas of packaging (every product its own box with its face on it),
// endcaps with their offers, the frozen aisle behind lit glass doors, the dairy and the meat in open cases and the
// drinks in glass-door coolers along the back, the produce piled on angled tables and up the wall case, the
// bananas, the melons, the flowers by the doors, the bakery's racks and its glass case, four checkouts with their
// belts, scanners, tills and lane lights, and the carts lined up by the doors.
// ============================================================
const MK_ROWS = ['breakfast', 'pantry', 'snacks', 'drinks', 'frozen', 'household', 'dairy', 'meat', 'cold', 'baking', 'bakery', 'pastry'];
const MK_PXM = 480, MK_AT = 2048, MK_RH = 160;
// what's on the shelves: [kind, width m, height m (one of them), colour, accent, lettering, name, brand, stacked]
const MK_GOODS = {
  breakfast: [
    ['box', 0.19, 0.29, '#c8322a', '#f4d03c', '#ffffff', 'OAT RINGS', 'Sunvale'], ['box', 0.19, 0.29, '#2a5aa8', '#e8eef6', '#ffffff', 'BRAN FLAKES', 'Sunvale'],
    ['box', 0.2, 0.3, '#f0b02a', '#8a3a1a', '#5a2410', 'HONEY PUFFS', 'Larkfield'], ['box', 0.18, 0.28, '#5a2a78', '#f2d24a', '#ffffff', 'CHOCO BITES', 'Larkfield'],
    ['box', 0.17, 0.27, '#2a7a48', '#f2ead8', '#ffffff', 'GRANOLA', 'Hilltop'], ['can', 0.13, 0.24, '#efe0bf', '#8a2a2a', '#8a2a2a', 'OATS', 'Old Mill'],
    ['box', 0.15, 0.22, '#f2c24a', '#2a4a8a', '#2a4a8a', 'PANCAKE', 'Griddle'], ['bottle', 0.09, 0.22, '#8a4a10', '#f0e2c0', '#5a2a10', 'SYRUP', 'Maple Hill'],
    ['bag', 0.13, 0.24, '#2a1a12', '#c8a050', '#c8a050', 'COFFEE', 'Tidewater'], ['can', 0.14, 0.17, '#b8242a', '#1a1a1a', '#ffffff', 'DARK ROAST', 'Bayside'],
    ['loaf', 0.28, 0.13, '#c8873a', '#f2ead8', '#2a5aa8', 'WHITE', 'Harbor Fresh'], ['loaf', 0.28, 0.13, '#8a5a2a', '#f2ead8', '#2a7a48', 'WHEAT', 'Harbor Fresh'],
    ['jar', 0.1, 0.14, '#c8873a', '#c8282a', '#ffffff', 'PEANUT BUTTER', 'Hilltop'], ['jar', 0.08, 0.12, '#7a1424', '#f2ead8', '#7a1424', 'JAM', 'Bramble'],
    ['box', 0.12, 0.08, '#2a6a4a', '#f2ead8', '#ffffff', 'GREEN TEA', 'Leaf & Co', 2],
  ],
  pantry: [
    ['box', 0.08, 0.27, '#2448b0', '#f2d27a', '#ffffff', 'SPAGHETTI', 'Bella'], ['box', 0.13, 0.2, '#2448b0', '#f2d27a', '#ffffff', 'PENNE', 'Bella'],
    ['jar', 0.09, 0.18, '#a8281a', '#f0e6d2', '#a8281a', 'MARINARA', 'Bella'], ['bag', 0.16, 0.22, '#f2f0e8', '#c8282a', '#c8282a', 'RICE', 'Golden Field'],
    ['can', 0.075, 0.105, '#c8282a', '#f4f2ee', '#ffffff', 'TOMATO SOUP', 'Kettle', 2], ['can', 0.075, 0.11, '#2a5a2a', '#f2ead8', '#ffffff', 'BLACK BEANS', 'Rancho', 2],
    ['can', 0.1, 0.12, '#c83a2a', '#2a7a2a', '#ffffff', 'DICED TOMATOES', 'Golden Field', 2], ['can', 0.085, 0.04, '#2a4a8a', '#e8e8e8', '#ffffff', 'TUNA', 'Tidewater', 4],
    ['bottle', 0.07, 0.28, '#5a6a14', '#1a1a1a', '#e8d08a', 'OLIVE OIL', 'Bella'], ['bottle', 0.1, 0.3, '#e2c24a', '#c8282a', '#ffffff', 'VEG OIL', 'Golden Field'],
    ['box', 0.12, 0.17, '#2a5ac8', '#f2c22a', '#ffffff', 'MAC & CHEESE', 'Hilltop'], ['bottle', 0.08, 0.22, '#c8201a', '#f2f2f2', '#c8201a', 'KETCHUP', 'Bayside'],
    ['can', 0.09, 0.12, '#f2e2a0', '#2a6a2a', '#2a6a2a', 'SWEET CORN', 'Golden Field', 2], ['bag', 0.22, 0.05, '#f2e8c8', '#2a8a3a', '#c8282a', 'TORTILLAS', 'Rancho', 3],
  ],
  snacks: [
    ['bag', 0.22, 0.32, '#f2c22a', '#c8282a', '#c8282a', 'KETTLE CRISPS', 'Crisp & Co'], ['bag', 0.22, 0.32, '#c8282a', '#f2c22a', '#ffffff', 'BBQ', 'Crisp & Co'],
    ['bag', 0.22, 0.32, '#2a6ac8', '#f2f2f2', '#ffffff', 'SALT & VINEGAR', 'Crisp & Co'], ['bag', 0.22, 0.32, '#2a8a3a', '#f2f2f2', '#ffffff', 'SOUR CREAM', 'Crisp & Co'],
    ['bag', 0.2, 0.3, '#f28a1a', '#2a2a2a', '#ffffff', 'CHEESE CURLS', 'Puffo'], ['bag', 0.22, 0.32, '#1a1a1a', '#f2a01a', '#f2a01a', 'TORTILLA', 'Rancho'],
    ['box', 0.2, 0.07, '#2a3a8a', '#f2ead8', '#ffffff', 'CHOC CHIP', 'Granny Bea', 3], ['box', 0.18, 0.23, '#c8282a', '#f2c22a', '#ffffff', 'CRACKERS', 'Hilltop'],
    ['box', 0.15, 0.2, '#f2c22a', '#c8282a', '#c8282a', 'POPCORN', 'Pop Shop'], ['bag', 0.2, 0.28, '#2a5a9a', '#f2c24a', '#ffffff', 'PRETZELS', 'Twist'],
    ['can', 0.11, 0.14, '#2a3a8a', '#c8a050', '#ffffff', 'MIXED NUTS', 'Hilltop'], ['bag', 0.15, 0.2, '#8a2a8a', '#f2c22a', '#ffffff', 'GUMMIES', 'Sugarbay'],
  ],
  drinks: [
    ['bottle', 0.11, 0.33, '#3a1a0a', '#c8201a', '#ffffff', 'COLA', 'Bayside'], ['bottle', 0.11, 0.33, '#b8e0a0', '#2a9a3a', '#ffffff', 'LEMON-LIME', 'Bayside'],
    ['bottle', 0.11, 0.33, '#f28a1a', '#f2f2f2', '#f28a1a', 'ORANGE', 'Fizzy'], ['bottle', 0.11, 0.33, '#3a1a0a', '#6a3a1a', '#f2d2a0', 'ROOT BEER', 'Bayside'],
    ['bottle', 0.11, 0.33, '#3a1a0a', '#c8c8cc', '#c8201a', 'DIET COLA', 'Bayside'], ['box', 0.4, 0.13, '#c8201a', '#ffffff', '#ffffff', '12 CANS', 'Bayside Cola', 2],
    ['case', 0.4, 0.22, '#9ad2f2', '#2a8ad8', '#ffffff', 'SPRING WATER', 'Clearwater'], ['bottle', 0.08, 0.26, '#d8eef8', '#2a8ad8', '#ffffff', 'WATER', 'Clearwater'],
    ['jug', 0.11, 0.25, '#c89a3a', '#f2ead8', '#8a5a1a', 'APPLE JUICE', 'Orchard'], ['bottle', 0.08, 0.22, '#2a6ae8', '#f2f2f2', '#2a6ae8', 'SPORT', 'Surge'],
    ['bottle', 0.08, 0.22, '#e82a3a', '#f2f2f2', '#e82a3a', 'SPORT', 'Surge'], ['bottle', 0.08, 0.22, '#f2e22a', '#2a2a2a', '#2a2a2a', 'SPORT', 'Surge'],
    ['jug', 0.11, 0.25, '#8a4a1a', '#f2d24a', '#f2d24a', 'ICED TEA', 'Sunvale'], ['box', 0.25, 0.12, '#2ab8c8', '#f2f2f2', '#ffffff', 'SPARKLING', 'Clearwater', 2],
  ],
  frozen: [
    ['box', 0.3, 0.05, '#c8282a', '#f2c24a', '#ffffff', 'PEPPERONI', 'Brick Oven', 4], ['box', 0.3, 0.05, '#2a2a2a', '#c8282a', '#ffffff', 'SUPREME', 'Brick Oven', 4],
    ['tub', 0.15, 0.13, '#f2ead8', '#8a4a2a', '#8a4a2a', 'VANILLA', 'Creamery', 2], ['tub', 0.15, 0.13, '#4a2a1a', '#f2ead8', '#f2ead8', 'CHOCOLATE', 'Creamery', 2],
    ['tub', 0.15, 0.13, '#e88aa8', '#f2ead8', '#ffffff', 'STRAWBERRY', 'Creamery', 2], ['bag', 0.18, 0.24, '#2a8a3a', '#f2f2f2', '#ffffff', 'PEAS', 'Green Valley'],
    ['bag', 0.18, 0.24, '#2a6a2a', '#f2c22a', '#ffffff', 'MIXED VEG', 'Green Valley'], ['box', 0.2, 0.045, '#2a4a8a', '#f2c24a', '#ffffff', 'MEATLOAF', 'Supper Club', 4],
    ['box', 0.2, 0.045, '#6a2a2a', '#f2ead8', '#ffffff', 'LASAGNA', 'Supper Club', 4], ['bag', 0.2, 0.25, '#c8501a', '#f2c24a', '#ffffff', 'BURRITOS', 'Rancho'],
    ['box', 0.15, 0.2, '#f2c24a', '#2a4a8a', '#2a4a8a', 'WAFFLES', 'Griddle'], ['bag', 0.2, 0.26, '#f2f2f2', '#c8282a', '#c8282a', 'FRIES', 'Golden Field'],
  ],
  household: [
    ['pack', 0.4, 0.3, '#2a6ac8', '#f6f6f2', '#ffffff', 'PAPER TOWELS', 'Softly'], ['pack', 0.4, 0.3, '#8ab8e8', '#f6f6f2', '#2a4a8a', 'BATH TISSUE', 'Softly'],
    ['jug', 0.2, 0.3, '#f28a1a', '#2a4ab8', '#ffffff', 'ULTRA CLEAN', 'Brightwash'], ['jug', 0.2, 0.3, '#2a5ac8', '#f2c22a', '#ffffff', 'FRESH', 'Brightwash'],
    ['bottle', 0.07, 0.22, '#3ab84a', '#f2f2f2', '#ffffff', 'DISH SOAP', 'Sparkle'], ['bottle', 0.07, 0.22, '#e8d22a', '#f2f2f2', '#2a2a2a', 'LEMON', 'Sparkle'],
    ['box', 0.25, 0.12, '#1a1a1a', '#f2c22a', '#f2c22a', 'TRASH BAGS', 'Tuff', 2], ['box', 0.15, 0.1, '#f2c22a', '#2a8a3a', '#2a8a3a', 'SPONGES', 'Sparkle', 2],
    ['jug', 0.15, 0.28, '#f6f6f2', '#2a5ac8', '#2a5ac8', 'BLEACH', 'Brightwash'], ['spray', 0.09, 0.26, '#2ab8e8', '#f2f2f2', '#2a5ac8', 'GLASS', 'Sparkle'],
    ['box', 0.22, 0.12, '#c8282a', '#f2f2f2', '#ffffff', 'FOIL', 'Kitchen Pro', 2],
  ],
  dairy: [
    ['jug', 0.16, 0.27, '#f6f6f2', '#2a6ac8', '#2a6ac8', '2% MILK', 'Harbor Fresh'], ['jug', 0.16, 0.27, '#f6f6f2', '#c8282a', '#c8282a', 'WHOLE MILK', 'Harbor Fresh'],
    ['jug', 0.16, 0.27, '#f6f6f2', '#8a2a8a', '#8a2a8a', 'SKIM', 'Harbor Fresh'], ['carton', 0.1, 0.25, '#f2f2f2', '#2a6ac8', '#2a6ac8', 'MILK', 'Meadow'],
    ['jug', 0.11, 0.25, '#f29a1a', '#f2f2f2', '#2a8a3a', 'ORANGE JUICE', 'Orchard'], ['tub', 0.07, 0.08, '#f2f2f2', '#e86a8a', '#e86a8a', 'YOGURT', 'Meadow', 3],
    ['tub', 0.07, 0.08, '#f2f2f2', '#6a8ae8', '#6a8ae8', 'YOGURT', 'Meadow', 3], ['tub', 0.12, 0.12, '#f2f2f2', '#2a8a3a', '#2a8a3a', 'GREEK', 'Meadow'],
    ['egg', 0.3, 0.07, '#e8dcc0', '#2a6a3a', '#2a6a3a', 'LARGE EGGS', 'Sunny Acres', 3], ['box', 0.13, 0.07, '#f2e2a0', '#c8282a', '#c8282a', 'BUTTER', 'Meadow', 2],
    ['block', 0.12, 0.05, '#f2a01a', '#2a4a2a', '#ffffff', 'CHEDDAR', 'Meadow', 3], ['block', 0.12, 0.05, '#f2ead0', '#2a4a8a', '#ffffff', 'MOZZARELLA', 'Meadow', 3],
  ],
  meat: [
    ['tray', 0.26, 0.05, '#b8323a', '#f2f2f2', '#2a2a2a', 'GROUND BEEF', '80/20', 2], ['tray', 0.26, 0.05, '#f0c4a4', '#f2f2f2', '#2a2a2a', 'CHICKEN BREAST', 'Boneless', 2],
    ['tray', 0.26, 0.05, '#8a2a2a', '#f2f2f2', '#2a2a2a', 'RIBEYE', 'Choice', 2], ['tray', 0.26, 0.05, '#d88a8a', '#f2f2f2', '#2a2a2a', 'PORK CHOPS', 'Bone-in', 2],
    ['tray', 0.26, 0.04, '#f28a5a', '#f2f2f2', '#2a2a2a', 'SALMON', 'Atlantic', 2], ['bacon', 0.25, 0.03, '#c84a3a', '#f2ead8', '#ffffff', 'BACON', 'Smokehouse', 3],
    ['bag', 0.2, 0.1, '#c84a3a', '#f2ead8', '#ffffff', 'SAUSAGES', 'Smokehouse', 2], ['tub', 0.12, 0.06, '#f2d8c8', '#2a6a3a', '#2a6a3a', 'DELI TURKEY', 'Harbor Fresh', 3],
  ],
  cold: [
    ['six', 0.2, 0.25, '#5a3a1a', '#c8a050', '#1a1a1a', 'HARBOR LAGER', 'Brewing Co'], ['six', 0.2, 0.25, '#3a2a12', '#2a5a2a', '#f2ead8', 'PALE ALE', 'Cobalt'],
    ['six', 0.2, 0.25, '#1a1a12', '#1a1a3a', '#c8a050', 'STOUT', 'Cobalt'], ['box', 0.4, 0.13, '#2a5ac8', '#f2f2f2', '#ffffff', 'LIGHT LAGER', 'Bay', 2],
    ['wine', 0.08, 0.31, '#1a2a12', '#f2ead8', '#7a1424', 'CABERNET', 'Hillside'], ['wine', 0.08, 0.31, '#c8c87a', '#f2ead8', '#2a4a2a', 'CHARDONNAY', 'Hillside'],
    ['wine', 0.08, 0.31, '#2a0a12', '#1a1a1a', '#c8a050', 'MERLOT', 'Reserve'], ['can', 0.06, 0.16, '#1a1a1a', '#8ae82a', '#8ae82a', 'VOLT', 'Energy'],
    ['can', 0.06, 0.16, '#2a2a8a', '#c8ccd0', '#ffffff', 'BOOST', 'Energy'], ['bottle', 0.07, 0.2, '#3a2a1a', '#f2ead8', '#3a2a1a', 'COLD BREW', 'Tidewater'],
  ],
  baking: [
    ['sack', 0.17, 0.28, '#f2ead8', '#2a5ac8', '#2a5ac8', 'FLOUR', 'Old Mill'], ['sack', 0.15, 0.24, '#f6f6f2', '#c8282a', '#c8282a', 'SUGAR', 'Golden Field'],
    ['box', 0.15, 0.2, '#c8285a', '#f2c22a', '#ffffff', 'CAKE MIX', 'Griddle'], ['jar', 0.045, 0.1, '#8a2a1a', '#f2ead8', '#2a2a2a', 'PAPRIKA', 'Spice Co', 2],
    ['jar', 0.045, 0.1, '#2a4a1a', '#f2ead8', '#2a2a2a', 'BASIL', 'Spice Co', 2], ['jar', 0.045, 0.1, '#c8a050', '#f2ead8', '#2a2a2a', 'CUMIN', 'Spice Co', 2],
    ['box', 0.08, 0.12, '#f2a01a', '#2a4ab8', '#2a4ab8', 'BAKING SODA', 'Old Mill', 2], ['jar', 0.09, 0.14, '#c83a1a', '#f2c22a', '#ffffff', 'SALSA', 'Rancho'],
    ['bottle', 0.06, 0.2, '#1a0a05', '#c8282a', '#ffffff', 'SOY SAUCE', 'Kanto'], ['bag', 0.15, 0.2, '#5a3a1a', '#f2ead8', '#ffffff', 'CHOC CHIPS', 'Old Mill'],
    ['box', 0.12, 0.2, '#2a8a5a', '#f2ead8', '#ffffff', 'RAMEN', 'Kanto'],
  ],
  bakery: [
    ['loaf', 0.3, 0.13, '#b8732a', '#f2e8d0', '#7a4a1a', 'SOURDOUGH', 'Baked today'], ['baguette', 0.08, 0.34, '#d8a050', '#f2e2c0', '#7a4a1a', 'BAGUETTE', ''],
    ['loaf', 0.26, 0.12, '#8a5a2a', '#f2e8d0', '#5a3a1a', 'MULTIGRAIN', 'Baked today'], ['loaf', 0.25, 0.11, '#d8a050', '#f2e8d0', '#7a4a1a', 'DINNER ROLLS', '12 count'],
    ['box', 0.25, 0.06, '#f2ead8', '#c8a050', '#7a4a1a', 'APPLE PIE', 'Bakery', 2], ['loaf', 0.22, 0.1, '#c8873a', '#f2e8d0', '#7a4a1a', 'BAGELS', '6 count'],
  ],
  pastry: [
    ['donut', 0.3, 0.07, '#c88a40', '#e86a9a', '#ffffff', '', '', 2], ['donut', 0.3, 0.07, '#c88a40', '#4a2a1a', '#ffffff', '', '', 2],
    ['croissant', 0.3, 0.08, '#d8962e', '#b8742a', '#ffffff', '', '', 2], ['muffin', 0.3, 0.1, '#8a5a2a', '#5a3218', '#ffffff', '', ''],
    ['cake', 0.25, 0.14, '#f6efe2', '#e86a9a', '#ffffff', '', ''], ['cookie', 0.3, 0.05, '#c88a40', '#4a2a1a', '#ffffff', '', '', 2],
  ],
};
// ---------- the packaging atlas: twelve rows of products standing side by side, the shelf-edge price strip under
// them, and a white patch for every face that's only a colour ----------
const MarketArt = {
  T: null,
  build() {
    if (this.T) return this.T;
    const c = document.createElement('canvas'); c.width = c.height = MK_AT;
    const g = c.getContext('2d');
    g.fillStyle = '#121416'; g.fillRect(0, 0, MK_AT, MK_AT);
    const rows = {};
    MK_ROWS.forEach((cat, r) => { rows[cat] = this.row(g, cat, r); });
    this.prices(g, 1928, 56);
    g.fillStyle = '#ffffff'; g.fillRect(0, 1984, MK_AT, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; t.wrapS = THREE.RepeatWrapping;
    this.T = { tex: t, rows, white: [0.5, 1 - 2016 / MK_AT], strip: [1 - 1984 / MK_AT, 1 - 1928 / MK_AT] };
    return this.T;
  },
  // one row: the category's products in facings (two to six of a kind side by side), left to right
  row(g, cat, r) {
    const L = MK_GOODS[cat], yb = (r + 1) * MK_RH - 1, R = mulberry32(r * 7919 + 13), out = [];
    let x = 2, k = 0;
    const order = L.map((_, i) => i).sort(() => R() - 0.5);
    while (x < MK_AT - 24) {
      const P = L[order[k++ % order.length]], n = P[8] || 1;
      const wpx = Math.round(P[1] * MK_PXM), hpx = Math.min(MK_RH - 4, Math.round(P[2] * n * MK_PXM));
      let cnt = P[1] < 0.1 ? 3 + Math.floor(R() * 4) : P[1] < 0.2 ? 2 + Math.floor(R() * 3) : 1 + Math.floor(R() * 2);
      while (cnt > 1 && x + cnt * (wpx + 1) > MK_AT - 4) cnt--;
      if (x + cnt * (wpx + 1) > MK_AT - 4) break;
      for (let q = 0; q < cnt; q++) {
        const px = x + q * (wpx + 1);
        if (n > 1) { const h1 = hpx / n; for (let s = 0; s < n; s++) this.draw(g, px, yb - s * h1, wpx, h1 - 1, P); }
        else this.draw(g, px, yb, wpx, hpx, P);
      }
      const fw = cnt * (wpx + 1) - 1;
      const col = new THREE.Color(P[3]), acc = new THREE.Color(P[4]);
      const light = ['bottle', 'wine', 'jar', 'spray', 'jug', 'case'].includes(P[0]);
      out.push({ px0: x, px1: x + fw, yb: yb + 1, hpx, w: fw / MK_PXM, h: hpx / MK_PXM, side: (light ? acc : col).clone().multiplyScalar(0.62), top: (light ? acc : col).clone().multiplyScalar(0.8),
        name: P[6] || P[0].toUpperCase(), kind: P[0], one: [x, x + wpx], oneH: Math.round(hpx / n), ow: P[1], oh: P[2] });
      x += fw + 3;
    }
    return out;
  },
  // the shelf-edge strip: price labels in a channel, every so often a yellow offer tag
  prices(g, y0, h) {
    g.fillStyle = '#f4f4f0'; g.fillRect(0, y0, MK_AT, h);
    g.fillStyle = '#b8bcc0'; g.fillRect(0, y0, MK_AT, 4); g.fillRect(0, y0 + h - 4, MK_AT, 4);
    const R = mulberry32(77);
    for (let x = 6, k = 0; x < MK_AT - 120; x += 128, k++) {
      const sale = k % 5 === 3;
      g.fillStyle = sale ? '#f6d21e' : '#ffffff'; g.fillRect(x, y0 + 6, 116, h - 12);
      g.strokeStyle = '#c8ccd0'; g.lineWidth = 1; g.strokeRect(x + 0.5, y0 + 6.5, 115, h - 13);
      g.fillStyle = sale ? '#c81e1e' : '#16181a'; g.font = '700 30px "Oswald", Arial, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
      g.fillText('$' + (1 + Math.floor(R() * 9)) + '.' + ['99', '49', '29', '79', '19'][Math.floor(R() * 5)], x + 110, y0 + h - 12);
      g.fillStyle = '#5a5e64'; g.font = '600 10px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'left'; g.fillText(sale ? 'SALE' : 'UNIT PRICE', x + 5, y0 + 18);
      for (let b = 0; b < 14; b++) g.fillRect(x + 5 + b * 3, y0 + h - 22, R() < 0.5 ? 1 : 2, 10);
    }
  },
  // ---------- one product's face, its bottom-left at (x, yb), w by h pixels ----------
  draw(g, x, yb, w, h, P) {
    const [kind, , , c1, c2, c3, t1, t2] = P, top = yb - h, cx = x + w / 2;
    const text = (s, tx, ty, size, col, wt = 700, font = '"Oswald", Arial, sans-serif', mw = w * 0.9) => {
      if (!s || size < 5) return;
      g.fillStyle = col; g.font = `${wt} ${Math.round(size)}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, tx, ty, mw);
    };
    const shadeOver = (path) => {
      g.save(); path(); g.clip();
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.04)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.02)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
      g.fillStyle = gr; g.fillRect(x, top, w, h);
      const gv = g.createLinearGradient(0, top, 0, yb); gv.addColorStop(0, 'rgba(255,255,255,0.08)'); gv.addColorStop(1, 'rgba(0,0,0,0.16)');
      g.fillStyle = gv; g.fillRect(x, top, w, h);
      g.restore();
    };
    const rr = (x0, y0, ww, hh, r) => { g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(x0 + ww - r, y0); g.quadraticCurveTo(x0 + ww, y0, x0 + ww, y0 + r); g.lineTo(x0 + ww, y0 + hh - r); g.quadraticCurveTo(x0 + ww, y0 + hh, x0 + ww - r, y0 + hh); g.lineTo(x0 + r, y0 + hh); g.quadraticCurveTo(x0, y0 + hh, x0, y0 + hh - r); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.closePath(); };
    switch (kind) {
      case 'box': {
        const path = () => { g.beginPath(); g.rect(x, top, w, h); };
        g.fillStyle = c1; g.fillRect(x, top, w, h);
        g.fillStyle = c2; g.fillRect(x, top, w, Math.max(2, h * 0.17)); g.fillRect(x, yb - h * 0.07, w, h * 0.07);
        if (h > w * 0.9) {
          // a tall box: the brand at the top, the name big, a bowl or a picture below
          text(t2, cx, top + h * 0.09, h * 0.075, c1, 700);
          text(t1, cx, top + h * 0.34, Math.min(h * 0.13, w * 0.24), c3, 700);
          g.fillStyle = 'rgba(255,255,255,0.88)'; g.beginPath(); g.ellipse(cx, yb - h * 0.24, w * 0.34, h * 0.1, 0, 0, TAU); g.fill();
          g.fillStyle = c2; g.beginPath(); g.ellipse(cx, yb - h * 0.27, w * 0.26, h * 0.06, 0, 0, TAU); g.fill();
        } else {
          text(t1, cx, top + h * 0.56, Math.min(h * 0.42, w * 0.13), c3, 700);
          if (h > 18) text(t2, x + w * 0.2, top + h * 0.1 + 2, h * 0.16, c1, 600, '"Barlow Semi Condensed", Arial, sans-serif', w * 0.35);
        }
        shadeOver(path);
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.strokeRect(x + 0.5, top + 0.5, w - 1, h - 1);
        break;
      }
      case 'can': {
        const path = () => rr(x + 1, top, w - 2, h, Math.min(4, w * 0.12));
        path(); g.fillStyle = c1; g.fill();
        g.fillStyle = c2; g.fillRect(x + 1, top + h * 0.38, w - 2, h * 0.26);
        text(t1, cx, top + h * 0.51, Math.min(h * 0.17, w * 0.16), c3, 700);
        text(t2, cx, top + h * 0.22, h * 0.12, c3, 600, '"Barlow Semi Condensed", Arial, sans-serif');
        // the rims, top and bottom
        g.fillStyle = '#c8ccd0'; g.fillRect(x + 1, top, w - 2, Math.max(1.5, h * 0.05)); g.fillRect(x + 1, yb - Math.max(1.5, h * 0.04), w - 2, Math.max(1.5, h * 0.04));
        // (a can's round: bright down the middle, dark at the sides)
        g.save(); path(); g.clip();
        const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.4)');
        g.fillStyle = gr; g.fillRect(x, top, w, h); g.restore();
        break;
      }
      case 'bottle': case 'wine': case 'spray': {
        const wine = kind === 'wine', spray = kind === 'spray';
        const sh = wine ? 0.55 : 0.62, nw = wine ? 0.24 : 0.34, cap = wine ? 0.12 : 0.07;
        const path = () => {
          g.beginPath(); const bl = x + 1, br = x + w - 1, ys = yb - h * sh, yn = top + h * (cap + (wine ? 0.22 : 0.12)), nl = cx - w * nw / 2, nr = cx + w * nw / 2;
          g.moveTo(bl, yb - 2); g.lineTo(bl, ys); g.bezierCurveTo(bl, ys - h * 0.12, nl, yn + h * 0.06, nl, yn); g.lineTo(nl, top + h * cap); g.lineTo(nr, top + h * cap); g.lineTo(nr, yn);
          g.bezierCurveTo(nr, yn + h * 0.06, br, ys - h * 0.12, br, ys); g.lineTo(br, yb - 2); g.quadraticCurveTo(br, yb, br - 3, yb); g.lineTo(bl + 3, yb); g.quadraticCurveTo(bl, yb, bl, yb - 2); g.closePath();
        };
        path(); g.fillStyle = c1; g.fill();
        if (!wine && !spray) { g.save(); path(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, top, w, h * 0.3); g.restore(); }
        // the label round the body, the cap (a trigger for a spray)
        g.fillStyle = c2; g.fillRect(x + 1, yb - h * (wine ? 0.42 : 0.5), w - 2, h * (wine ? 0.24 : 0.26));
        text(t1, cx, yb - h * (wine ? 0.3 : 0.37), Math.min(h * 0.07, w * 0.2), c3, 700);
        text(t2, cx, yb - h * (wine ? 0.37 : 0.44), h * 0.045, c3, 600, '"Barlow Semi Condensed", Arial, sans-serif');
        g.fillStyle = wine ? '#2a1a12' : spray ? '#f2f2f2' : c2; g.fillRect(cx - w * nw * 0.55, top, w * nw * 1.1, h * cap + 1);
        if (spray) { g.fillStyle = c3; g.fillRect(cx - w * 0.1, top, w * 0.55, h * 0.06); g.fillRect(cx + w * 0.05, top + h * 0.06, w * 0.12, h * 0.08); }
        shadeOver(path);
        break;
      }
      case 'jug': {
        const path = () => {
          g.beginPath(); const yt = top + h * 0.28;
          g.moveTo(x + 1, yb - 3); g.lineTo(x + 1, yt + h * 0.08); g.quadraticCurveTo(x + 1, yt, x + w * 0.22, yt - h * 0.06); g.lineTo(x + w * 0.3, top + h * 0.08); g.lineTo(x + w * 0.56, top + h * 0.08);
          g.lineTo(x + w * 0.66, yt - h * 0.1); g.lineTo(x + w - 2, yt); g.lineTo(x + w - 1, yb - 3); g.quadraticCurveTo(x + w - 1, yb, x + w - 4, yb); g.lineTo(x + 4, yb); g.quadraticCurveTo(x + 1, yb, x + 1, yb - 3); g.closePath();
        };
        path(); g.fillStyle = c1; g.fill();
        // the handle's hole, the cap, the label
        g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.ellipse(x + w * 0.8, top + h * 0.3, w * 0.08, h * 0.07, 0, 0, TAU); g.fill();
        g.fillStyle = c2; g.fillRect(x + w * 0.3, top, w * 0.26, h * 0.09);
        g.fillStyle = c2; g.globalAlpha = 0.9; g.fillRect(x + 2, top + h * 0.45, w - 4, h * 0.3); g.globalAlpha = 1;
        text(t1, cx, top + h * 0.6, Math.min(h * 0.08, w * 0.15), c1 === '#f6f6f2' ? '#ffffff' : c3, 700);
        text(t2, cx, top + h * 0.5, h * 0.05, c1, 600, '"Barlow Semi Condensed", Arial, sans-serif');
        shadeOver(path);
        break;
      }
      case 'carton': {
        const path = () => { g.beginPath(); g.moveTo(x + 1, yb); g.lineTo(x + 1, top + h * 0.22); g.lineTo(cx, top + h * 0.06); g.lineTo(x + w - 1, top + h * 0.22); g.lineTo(x + w - 1, yb); g.closePath(); };
        path(); g.fillStyle = c1; g.fill();
        g.fillStyle = c2; g.fillRect(x + 1, top + h * 0.22, w - 2, h * 0.12); g.fillRect(cx - 1, top, 2, h * 0.07);
        text(t1, cx, top + h * 0.55, Math.min(h * 0.12, w * 0.24), c2, 700);
        text(t2, cx, top + h * 0.72, h * 0.06, '#5a5e64', 600, '"Barlow Semi Condensed", Arial, sans-serif');
        shadeOver(path);
        break;
      }
      case 'bag': case 'sack': {
        const sack = kind === 'sack';
        const path = () => { g.beginPath(); const i = sack ? 1 : w * 0.05; g.moveTo(x + i, top + 3); g.lineTo(x + w - i, top + 3); g.quadraticCurveTo(x + w + (sack ? 0 : w * 0.03), top + h * 0.5, x + w - i, yb - 2); g.lineTo(x + i, yb - 2); g.quadraticCurveTo(x - (sack ? 0 : w * 0.03), top + h * 0.5, x + i, top + 3); g.closePath(); };
        path(); g.fillStyle = c1; g.fill();
        g.save(); path(); g.clip();
        if (!sack) {
          // a crisp bag: a burst behind the name, a picture of what's in it, the crimped top
          g.fillStyle = c2; g.beginPath(); g.ellipse(cx, top + h * 0.42, w * 0.46, h * 0.2, -0.2, 0, TAU); g.fill();
          g.fillStyle = 'rgba(242,200,110,0.95)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + w * (0.3 + k * 0.14), yb - h * 0.2 - (k % 2) * h * 0.04, w * 0.12, h * 0.05, k, 0, TAU); g.fill(); }
        } else { g.fillStyle = c2; g.fillRect(x, top + h * 0.3, w, h * 0.3); }
        g.restore();
        text(t1, cx, top + h * (sack ? 0.45 : 0.42), Math.min(h * 0.11, w * 0.18), c3, 700);
        text(t2, cx, top + h * 0.16, h * 0.07, sack ? c2 : c3, 600, '"Barlow Semi Condensed", Arial, sans-serif');
        if (!sack) { g.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 0; k < w; k += 3) g.fillRect(x + k, top + 3, 1, h * 0.04); }
        // (a glossy bag catches the light)
        g.save(); path(); g.clip(); g.fillStyle = sack ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.22)'; g.fillRect(x + w * 0.15, top, w * 0.12, h); g.restore();
        shadeOver(path);
        break;
      }
      case 'jar': {
        const lid = h * 0.17;
        const path = () => rr(x + 1, top + lid * 0.8, w - 2, h - lid * 0.8, Math.min(6, w * 0.18));
        path(); g.fillStyle = c1; g.fill();
        g.fillStyle = c2; g.fillRect(x + 1, top + h * 0.38, w - 2, h * 0.36);
        text(t1, cx, top + h * 0.56, Math.min(h * 0.12, w * 0.16), c3 === '#ffffff' ? c1 : c3, 700);
        g.fillStyle = P[0] === 'jar' && c3 === '#2a2a2a' ? '#2a2a2a' : '#c8a050'; rr(x + w * 0.08, top, w * 0.84, lid, 2); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x + w * 0.15, top + lid, w * 0.08, h - lid - 4);
        shadeOver(path);
        break;
      }
      case 'tub': {
        const path = () => { g.beginPath(); g.moveTo(x + 1, top + h * 0.12); g.lineTo(x + w - 1, top + h * 0.12); g.lineTo(x + w - w * 0.08, yb); g.lineTo(x + w * 0.08, yb); g.closePath(); };
        path(); g.fillStyle = c1; g.fill();
        g.fillStyle = c2; g.fillRect(x, top, w, h * 0.13);
        g.save(); path(); g.clip(); g.fillStyle = c2; g.globalAlpha = 0.85; g.beginPath(); g.ellipse(cx, top + h * 0.62, w * 0.38, h * 0.22, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.restore();
        text(t1, cx, top + h * 0.62, Math.min(h * 0.2, w * 0.14), c3 === c2 ? '#ffffff' : c3, 700);
        text(t2, cx, top + h * 0.3, h * 0.12, c2, 600, '"Barlow Semi Condensed", Arial, sans-serif');
        shadeOver(path);
        break;
      }
      case 'egg': {
        const path = () => { g.beginPath(); g.rect(x, top + h * 0.1, w, h * 0.9); };
        g.fillStyle = c1; g.fillRect(x, top + h * 0.1, w, h * 0.9);
        g.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + w * (k + 0.5) / 6, top + h * 0.3, w / 14, h * 0.18, 0, 0, TAU); g.fill(); }
        g.fillStyle = c2; g.fillRect(x + w * 0.25, top + h * 0.5, w * 0.5, h * 0.4);
        text(t1, cx, top + h * 0.7, h * 0.28, '#ffffff', 700);
        shadeOver(path);
        break;
      }
      case 'block': {
        const path = () => rr(x + 1, top + 1, w - 2, h - 1, 3);
        path(); g.fillStyle = c1; g.fill();
        g.fillStyle = c2; g.fillRect(x + w * 0.1, top + h * 0.2, w * 0.8, h * 0.6);
        text(t1, cx, top + h * 0.5, Math.min(h * 0.4, w * 0.12), c3, 700);
        g.save(); path(); g.clip(); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x, top, w, h * 0.18); g.restore();
        break;
      }
      case 'tray': case 'bacon': {
        const path = () => { g.beginPath(); g.rect(x, top, w, h); };
        g.fillStyle = '#f4f4f2'; g.fillRect(x, top, w, h);
        // the meat under the film, a little marbled, the label sticker on it
        g.fillStyle = c1; rr(x + w * 0.06, top + h * 0.14, w * 0.88, h * 0.7, 4); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.25)';
        for (let k = 0; k < (kind === 'bacon' ? 8 : 5); k++) g.fillRect(x + w * (0.1 + k * (kind === 'bacon' ? 0.1 : 0.16)), top + h * 0.2, Math.max(1, w * 0.02), h * 0.58);
        if (kind === 'bacon') { g.fillStyle = c2; g.fillRect(x, top, w * 0.3, h); text(t1, x + w * 0.15, top + h * 0.5, h * 0.4, '#5a1a12', 700, undefined, w * 0.28); }
        else { g.fillStyle = '#ffffff'; g.fillRect(x + w * 0.58, top + h * 0.2, w * 0.36, h * 0.55); text(t1, x + w * 0.76, top + h * 0.38, h * 0.16, '#2a2a2a', 700, undefined, w * 0.34); text('$' + (5 + (t1.length % 9)) + '.99', x + w * 0.76, top + h * 0.62, h * 0.2, '#c81e1e', 700, undefined, w * 0.34); }
        g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, top, w, h * 0.12);
        shadeOver(path);
        break;
      }
      case 'pack': {
        const path = () => rr(x + 1, top + 1, w - 2, h - 1, 5);
        path(); g.fillStyle = c2; g.fill();
        // the rolls inside, lined up, and the printed band across them
        g.fillStyle = 'rgba(0,0,0,0.1)'; const nr = Math.max(2, Math.round(w / 22)); for (let k = 1; k < nr; k++) g.fillRect(x + (w * k) / nr - 1, top + 2, 2, h - 3);
        g.fillStyle = c1; g.fillRect(x + 1, top + h * 0.3, w - 2, h * 0.42);
        text(t1, cx, top + h * 0.45, Math.min(h * 0.12, w * 0.1), c3, 700);
        text(t2, cx, top + h * 0.62, h * 0.08, c3, 600, '"Barlow Semi Condensed", Arial, sans-serif');
        shadeOver(path);
        break;
      }
      case 'case': {
        const path = () => rr(x + 1, top + 1, w - 2, h - 1, 3);
        path(); g.fillStyle = c1; g.fill();
        // a shrink-wrapped case of bottles: the caps along the top, the bottles' shoulders, a band of labels
        const nb = Math.max(3, Math.round(w / 34));
        for (let k = 0; k < nb; k++) { const bx = x + (k + 0.5) * w / nb; g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(bx, top + h * 0.3, w / nb * 0.42, h * 0.14, 0, 0, TAU); g.fill(); g.fillStyle = c2; g.fillRect(bx - 3, top + 2, 6, h * 0.08); }
        g.fillStyle = c2; g.fillRect(x + 1, top + h * 0.5, w - 2, h * 0.24);
        text(t1, cx, top + h * 0.62, h * 0.14, c3, 700);
        g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + w * 0.1, top, w * 0.05, h);
        break;
      }
      case 'six': {
        // a six-pack: the carton's handle on top, the bottles' necks showing
        const path = () => { g.beginPath(); g.rect(x, top + h * 0.35, w, h * 0.65); };
        for (let k = 0; k < 3; k++) { const bx = x + w * (0.2 + k * 0.3); g.fillStyle = c1; g.fillRect(bx - w * 0.05, top + h * 0.06, w * 0.1, h * 0.32); g.fillStyle = '#c8a050'; g.fillRect(bx - w * 0.055, top + h * 0.04, w * 0.11, h * 0.05); }
        g.fillStyle = c2; g.fillRect(x, top + h * 0.35, w, h * 0.65);
        g.fillStyle = c2; g.fillRect(x + w * 0.35, top + h * 0.12, w * 0.3, h * 0.25);
        text(t1, cx, top + h * 0.62, Math.min(h * 0.14, w * 0.12), c3, 700);
        text(t2, cx, top + h * 0.8, h * 0.08, c3, 600, '"Barlow Semi Condensed", Arial, sans-serif');
        shadeOver(path);
        break;
      }
      case 'loaf': case 'baguette': {
        const bag = kind === 'baguette';
        const path = () => bag ? rr(x + 2, top, w - 4, h, 3) : rr(x + 1, top + h * 0.12, w - 2, h * 0.88, h * 0.35);
        path(); g.fillStyle = bag ? c2 : 'rgba(240,236,226,0.35)'; g.fill();
        // the bread through the bag (the top crust browner), the twist tie, the label
        g.save(); path(); g.clip();
        if (bag) { g.fillStyle = c1; g.beginPath(); g.ellipse(cx, top + h * 0.12, w * 0.4, h * 0.14, 0, 0, TAU); g.fill(); }
        else { const gr = g.createLinearGradient(0, top, 0, yb); gr.addColorStop(0, c1); gr.addColorStop(1, '#e8c890'); g.fillStyle = gr; g.fillRect(x, top + h * 0.15, w, h * 0.85); }
        g.restore();
        if (!bag) { g.fillStyle = c2; g.fillRect(x + w * 0.3, top + h * 0.35, w * 0.4, h * 0.42); text(t1, cx, top + h * 0.5, Math.min(h * 0.14, w * 0.06), c3, 700, undefined, w * 0.38); text(t2, cx, top + h * 0.67, h * 0.1, c3, 600, '"Barlow Semi Condensed", Arial, sans-serif', w * 0.38); }
        else { text('BAGUETTE', cx, top + h * 0.6, w * 0.22, c3, 700, undefined, h); }
        g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + w * 0.1, top + h * 0.2, w * 0.04, h * 0.7);
        shadeOver(path);
        break;
      }
      // the bakery case: trays of things, seen over the glass
      case 'donut': case 'croissant': case 'muffin': case 'cookie': {
        g.fillStyle = '#d8d2c6'; g.fillRect(x, yb - h * 0.12, w, h * 0.12);
        const n = Math.max(3, Math.round(w / (kind === 'cookie' ? 26 : 34)));
        for (let k = 0; k < n; k++) {
          const px = x + (k + 0.5) * w / n, r = w / n * 0.46;
          if (kind === 'donut') { g.fillStyle = c1; g.beginPath(); g.ellipse(px, yb - h * 0.4, r, h * 0.3, 0, 0, TAU); g.fill(); g.fillStyle = c2; g.beginPath(); g.ellipse(px, yb - h * 0.5, r * 0.95, h * 0.22, 0, Math.PI, TAU); g.fill(); }
          else if (kind === 'croissant') { g.fillStyle = c1; g.beginPath(); g.ellipse(px, yb - h * 0.4, r, h * 0.32, 0, 0, TAU); g.fill(); g.strokeStyle = c2; g.lineWidth = 1.5; for (let s = -2; s <= 2; s++) { g.beginPath(); g.moveTo(px + s * r * 0.3, yb - h * 0.7); g.lineTo(px + s * r * 0.36, yb - h * 0.12); g.stroke(); } }
          else if (kind === 'muffin') { g.fillStyle = '#e8dcc8'; g.fillRect(px - r * 0.7, yb - h * 0.5, r * 1.4, h * 0.4); g.fillStyle = c1; g.beginPath(); g.ellipse(px, yb - h * 0.55, r, h * 0.32, 0, Math.PI, TAU); g.fill(); g.fillStyle = c2; for (let s = 0; s < 4; s++) g.fillRect(px - r * 0.5 + s * r * 0.3, yb - h * 0.72, 2, 2); }
          else { g.fillStyle = c1; g.beginPath(); g.ellipse(px, yb - h * 0.45, r, h * 0.3, 0, 0, TAU); g.fill(); g.fillStyle = c2; for (let s = 0; s < 3; s++) g.fillRect(px - r * 0.4 + s * r * 0.35, yb - h * 0.55, 2.5, 2.5); }
        }
        break;
      }
      case 'cake': {
        g.fillStyle = '#e8e4dc'; g.fillRect(x, yb - h * 0.06, w, h * 0.06);
        g.fillStyle = c1; g.fillRect(x + w * 0.08, top + h * 0.25, w * 0.84, h * 0.69);
        g.fillStyle = c2; g.fillRect(x + w * 0.08, top + h * 0.5, w * 0.84, h * 0.08); g.fillRect(x + w * 0.08, top + h * 0.25, w * 0.84, h * 0.08);
        for (let s = 0; s < 6; s++) { g.fillStyle = s % 2 ? c2 : '#ffffff'; g.beginPath(); g.arc(x + w * (0.15 + s * 0.14), top + h * 0.22, w * 0.04, 0, TAU); g.fill(); }
        break;
      }
    }
  },
};
// what's on the produce tables and the price on each bin's little chalkboard: [name, price, colours, radius, long]
const MK_PRODUCE = [
  ['APPLES', '$1.99 lb', ['#b01e24', '#c8322a', '#9a1a20', '#d84a2a'], 0.042, 1], ['GREEN APPLES', '$1.99 lb', ['#8ab82a', '#9ac83a', '#7aa82a'], 0.042, 1],
  ['ORANGES', '$1.49 lb', ['#f2861a', '#e8761a', '#f29a2a'], 0.045, 1], ['LEMONS', '2 for $1', ['#f2d22a', '#e8c81a'], 0.036, 1.3],
  ['TOMATOES', '$2.49 lb', ['#d8301a', '#c8281a', '#e8401a'], 0.04, 0.85], ['BELL PEPPERS', '$1.29 each', ['#d8201a', '#f2c21a', '#3a8a2a', '#f28a1a'], 0.048, 1.1],
  ['AVOCADOS', '$1.25 each', ['#2a3a1a', '#33421f', '#26331a'], 0.04, 1.35], ['POTATOES', '$0.99 lb', ['#b8925a', '#a8824a', '#c8a26a'], 0.045, 1.4],
  ['ONIONS', '$1.19 lb', ['#c89a5a', '#b8823a', '#d8aa6a', '#7a2a4a'], 0.042, 1], ['LETTUCE', '$1.99 each', ['#6ab83a', '#7ac84a', '#5aa82a'], 0.085, 0.9],
  ['BROCCOLI', '$2.29 lb', ['#2a6a2a', '#235a22', '#2f7a30'], 0.07, 0.9], ['GRAPES', '$2.99 lb', ['#5a2a4a', '#6a2a5a', '#8ab84a'], 0.075, 1.4],
  ['PEACHES', '$2.49 lb', ['#f2a05a', '#e8804a', '#f2b86a'], 0.042, 1], ['PEARS', '$1.79 lb', ['#c8c24a', '#b8b23a', '#d8c85a'], 0.042, 1.3],
  ['LIMES', '4 for $1', ['#5a9a2a', '#4a8a22'], 0.03, 1.15], ['BANANAS', '$0.69 lb', ['#f2d23a'], 0.03, 3],
];
const MK_GREEN = '#2f6b3f', MK_CREAM = '#f4efe2';
const MarketGfx = {
  list: [], uGlow: { value: 0.5 }, uCart: { value: 0.15 },
  init() {
    if (!City.markets.length) return;
    this.mats();
    for (const M of City.markets) this.build(M);
    KitchenGfx.init();
  },
  // a PBR material lit from inside by uGlow (shared by everything in the store)
  glowMat(key, o = {}, U = this.uGlow) {
    const m = pbrMaterial(Object.assign({ key }, o)), base = m.onBeforeCompile;
    m.onBeforeCompile = sh => {
      base(sh); sh.uniforms.uGlow = U;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlow;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uGlow;');
    };
    m.customProgramCacheKey = () => 'pbr-' + key + '-mk';
    return m;
  },
  mats() {
    const A = MarketArt.build();
    this.atlas = A;
    this.signTex = this.signsAtlas();
    this.bandTex = this.bandsAtlas();
    const tiled = (t) => t ? { map: t } : {};
    this.ext = pbrMaterial({ key: 'mkExt', lampLit: true });
    this.extSt = pbrMaterial(Object.assign({ key: 'mkSt', lampLit: true }, Tex.stucco_c ? { map: Tex.stucco_c, normalMap: Tex.stucco_n, ns: 0.5 } : {}));
    this.extBl = pbrMaterial(Object.assign({ key: 'mkBl', lampLit: true }, Tex.concrete_c ? { map: Tex.concrete_c, normalMap: Tex.concrete_n, ns: 0.8 } : {}));
    this.roof = pbrMaterial(Object.assign({ key: 'mkRoof' }, Tex.gravel_c ? { map: Tex.gravel_c, normalMap: Tex.gravel_n, ns: 0.8 } : {}));
    this.inMat = this.glowMat('mkIn');
    this.prodMat = this.glowMat('mkProd', { map: A.tex });
    this.signMat = this.glowMat('mkSign', { map: this.signTex });
    this.bandMat = this.glowMat('mkBand', { map: this.bandTex });
    this.floorMat = this.glowMat('mkFloor', tiled(this.floorTex()));
    this.woodMat = this.glowMat('mkWood', tiled(this.woodTex()));
    this.glowB = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.glass = new THREE.MeshStandardMaterial({ color: 0xa8bcc6, metalness: 0.85, roughness: 0.05, transparent: true, opacity: 0.18, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
    this.frost = new THREE.MeshStandardMaterial({ color: 0xc8dce6, metalness: 0.6, roughness: 0.08, transparent: true, opacity: 0.22, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide });
    this.shopGlass = new THREE.MeshStandardMaterial({ color: 0x6a7c86, metalness: 0.9, roughness: 0.04, transparent: true, opacity: 0.32, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide });
    // the produce piled up: one ball for everything, coloured per piece
    this.fruitMat = this.glowMat('mkFruit', { mat: {} });
    this.cartFrame = this.glowMat('mkCart', {}, this.uCart);
    this.cartWire = this.glowMat('mkWire', { map: this.wireTex(), mat: { alphaTest: 0.5, side: THREE.DoubleSide } }, this.uCart);
    this.signMats = [];
  },
  // ---------- helpers ----------
  // a quad facing n (level), its bottom-left corner (as you look at it) at O, w along and h up; uv [u0, v0, u1, v1]
  face(B, n, O, w, h, col, rm, uv) {
    const tx = n[2], tz = -n[0], a = O, b = [O[0] + tx * w, O[1], O[2] + tz * w], c = [b[0], O[1] + h, b[2]], d = [O[0], O[1] + h, O[2]];
    if (uv) B.quad(a, b, c, d, col, rm, [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]);
    else B.quad(a, b, c, d, col, rm);
  },
  // a square bar from a to b, r its half-width
  tube(B, a, b, r, col, rm) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, f = [dx / L, dy / L, dz / L];
    const up = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let s = [f[1] * up[2] - f[2] * up[1], f[2] * up[0] - f[0] * up[2], f[0] * up[1] - f[1] * up[0]]; const sl = Math.hypot(...s); s = s.map(v => v / sl * r);
    let u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]]; const ul = Math.hypot(...u); u = u.map(v => v / ul * r);
    const P = (p, i, j) => [p[0] + s[0] * i + u[0] * j, p[1] + s[1] * i + u[1] * j, p[2] + s[2] * i + u[2] * j];
    const C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let k = 0; k < 4; k++) { const [i0, j0] = C[k], [i1, j1] = C[(k + 1) % 4]; B.quad(P(a, i0, j0), P(a, i1, j1), P(b, i1, j1), P(b, i0, j0), col, rm); }
  },
  // a horizontal cylinder along x (a duct), seg sides
  hcyl(B, x0, x1, y, z, r, col, rm, seg = 10) {
    for (let k = 0; k < seg; k++) {
      const a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU;
      B.quad([x0, y + Math.cos(a0) * r, z + Math.sin(a0) * r], [x0, y + Math.cos(a1) * r, z + Math.sin(a1) * r], [x1, y + Math.cos(a1) * r, z + Math.sin(a1) * r], [x1, y + Math.cos(a0) * r, z + Math.sin(a0) * r], col, rm);
    }
  },
  uvRect(W, H, x, y, w, h) { return [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H]; },
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; },
  // (the canvas let go once the picture is on the GPU, unless it's drawn on again: GpuOnly.texture, 04ab_light; the
  // market's, the cinema's, the bowling alley's, the hotel's and the pier's pictures all come through here)
  tex(c, rep) { const t = GpuOnly.texture(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); } return t; },
  // ---------- textures ----------
  // the store's floor: polished vinyl tiles, 30 cm, the odd one a shade darker (the canvas covers 2.4 m)
  floorTex() {
    const [c, g] = this.canvas(512, 512), R = mulberry32(5);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const k = R(), base = (i + j) % 2 ? 238 : 232, d = k < 0.08 ? -26 : k < 0.2 ? -8 : 0, v = base + d;
      g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(i * 64, j * 64, 64, 64);
      for (let s = 0; s < 40; s++) { const q = v - 16 - R() * 22; g.fillStyle = `rgba(${q},${q},${q - 4},0.5)`; g.fillRect(i * 64 + R() * 64, j * 64 + R() * 64, 1 + R() * 2, 1 + R() * 2); }
    }
    g.fillStyle = 'rgba(120,118,112,0.55)'; for (let k = 0; k <= 8; k++) { g.fillRect(k * 64 - 0.5, 0, 1, 512); g.fillRect(0, k * 64 - 0.5, 512, 1); }
    return this.tex(c, 1 / 2.4);
  },
  // under the produce: warm planks (the canvas covers 2.4 m)
  woodTex() {
    const [c, g] = this.canvas(512, 512), R = mulberry32(9);
    for (let j = 0; j < 16; j++) {
      let x = -R() * 300;
      while (x < 512) { const L = 160 + R() * 220, t = R(); g.fillStyle = `rgb(${150 + t * 40 | 0},${102 + t * 30 | 0},${62 + t * 22 | 0})`; g.fillRect(x, j * 32, L, 32);
        for (let s = 0; s < 6; s++) { g.fillStyle = 'rgba(70,40,20,0.12)'; g.fillRect(x, j * 32 + 3 + R() * 26, L, 1); }
        g.fillStyle = 'rgba(40,24,12,0.6)'; g.fillRect(x, j * 32, 1.5, 32); x += L; }
      g.fillStyle = 'rgba(40,24,12,0.55)'; g.fillRect(0, j * 32, 512, 1.5);
    }
    return this.tex(c, 1 / 2.4);
  },
  // a cart's wire: a chrome grid, see-through between (the canvas covers 24 cm)
  wireTex() {
    const [c, g] = this.canvas(128, 128);
    g.clearRect(0, 0, 128, 128); g.fillStyle = '#e8ecf0';
    for (let k = 0; k < 8; k++) { g.fillRect(k * 16, 0, 3, 128); g.fillRect(0, k * 16, 128, 3); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso;
    return t;
  },
  // the signs: the aisle signs, the cart return, the lane lights, the offer headers on the endcaps, the produce
  // chalkboards, the window posters, the bakery's line
  signsAtlas() {
    const W = 2048, H = 1024, [c, g] = this.canvas(W, H), U = (x, y, w, h) => this.uvRect(W, H, x, y, w, h);
    const T = (s, x, y, size, col, wt = 700, font = '"Oswald", Arial, sans-serif', align = 'center', mw) => { g.fillStyle = col; g.font = `${wt} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y, mw); };
    this.SG = { aisle: [], lane: [], ends: [], produce: [] };
    // aisle signs: the number in a white disc, what's down the aisle beside it
    for (let k = 0; k < 7; k++) {
      const x = (k % 4) * 512, y = Math.floor(k / 4) * 192, A = MK_AISLES[k];
      g.fillStyle = MK_GREEN; g.fillRect(x, y, 512, 192);
      g.strokeStyle = MK_CREAM; g.lineWidth = 4; g.strokeRect(x + 8, y + 8, 496, 176);
      g.fillStyle = MK_CREAM; g.beginPath(); g.arc(x + 92, y + 96, 62, 0, TAU); g.fill();
      T(String(A.n), x + 92, y + 100, 84, MK_GREEN, 800, '"Big Shoulders Display", Impact, sans-serif');
      const parts = A.sign.split(' · ');
      parts.forEach((s, i) => T(s.toUpperCase(), x + 330, y + 96 + (i - (parts.length - 1) / 2) * 50, 40, '#ffffff', 700, '"Oswald", Arial, sans-serif', 'center', 300));
      this.SG.aisle.push(U(x, y, 512, 192));
    }
    { const x = 1536, y = 192; g.fillStyle = MK_GREEN; g.fillRect(x, y, 512, 192); g.fillStyle = MK_CREAM; g.fillRect(x + 10, y + 10, 492, 172); T('CART RETURN', x + 256, y + 78, 64, MK_GREEN, 800); T('Thank you!', x + 256, y + 140, 40, MK_GREEN, 400, 'Pacifico, cursive'); this.SG.corral = U(x, y, 512, 192); }
    // lane numbers (lit when the lane's open) and the closed sign
    for (let k = 0; k < 4; k++) { const x = k * 128, y = 384; g.fillStyle = '#0e1210'; g.fillRect(x, y, 128, 128); g.fillStyle = '#7ef09a'; g.beginPath(); g.arc(x + 64, y + 64, 52, 0, TAU); g.fill(); T(String(k + 1), x + 64, y + 70, 86, '#0e1210', 800, '"Big Shoulders Display", Impact, sans-serif'); this.SG.lane.push(U(x, y, 128, 128)); }
    { const x = 512, y = 384; g.fillStyle = '#b81e24'; g.fillRect(x, y, 256, 128); g.fillStyle = '#ffffff'; g.fillRect(x + 8, y + 8, 240, 112); T('LANE', x + 128, y + 42, 40, '#b81e24', 700); T('CLOSED', x + 128, y + 88, 46, '#b81e24', 800); this.SG.closed = U(x, y, 256, 128); }
    const heads = [['SALE', '#f6d21e', '#c81e1e'], ['2 FOR $5', '#c81e1e', '#ffffff'], ['NEW!', MK_GREEN, '#ffffff'], ['WEEKLY DEALS', '#1f3a8a', '#f6d21e']];
    heads.forEach(([s, bg, fg], k) => { const x = 768 + k * 320, y = 384; g.fillStyle = bg; g.fillRect(x, y, 320, 128); g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, 304, 112); T(s, x + 160, y + 66, s.length > 6 ? 54 : 74, fg, 800, '"Big Shoulders Display", Impact, sans-serif', 'center', 290); this.SG.ends.push(U(x, y, 320, 128)); });
    // the produce chalkboards: a little black board in a wood frame, the name and the price in chalk
    MK_PRODUCE.forEach(([n, p], k) => {
      const x = (k % 8) * 256, y = 512 + Math.floor(k / 8) * 128;
      g.fillStyle = '#7a5232'; g.fillRect(x, y, 256, 128); g.fillStyle = '#1e2420'; g.fillRect(x + 8, y + 8, 240, 112);
      T(n, x + 128, y + 44, 34, '#f4f2ea', 700, '"Oswald", Arial, sans-serif', 'center', 228); T(p, x + 128, y + 90, 38, '#f6d24a', 400, 'Pacifico, cursive', 'center', 228);
      this.SG.produce.push(U(x, y, 256, 128));
    });
    // window posters
    { const x = 0, y = 768; g.fillStyle = '#f4efe2'; g.fillRect(x, y, 512, 256); g.fillStyle = MK_GREEN; g.fillRect(x, y, 512, 70); T('FRESH PRODUCE', x + 256, y + 38, 46, '#ffffff', 800);
      const fr = [['#c8322a', 120, 150], ['#f2861a', 200, 170], ['#8ab82a', 280, 150], ['#f2d22a', 360, 172], ['#6a2a5a', 430, 160]];
      for (const [col, fx, fy] of fr) { g.fillStyle = col; g.beginPath(); g.arc(x + fx, y + fy, 36, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(x + fx - 12, y + fy - 12, 9, 0, TAU); g.fill(); }
      T('picked fresh every day', x + 256, y + 228, 30, MK_GREEN, 400, 'Pacifico, cursive'); this.SG.posterA = U(x, y, 512, 256); }
    { const x = 512, y = 768; g.fillStyle = '#c81e1e'; g.fillRect(x, y, 512, 256); g.fillStyle = '#f6d21e'; g.fillRect(x + 14, y + 14, 484, 228); T('WEEKLY', x + 256, y + 70, 64, '#c81e1e', 800, '"Big Shoulders Display", Impact, sans-serif'); T('SPECIALS', x + 256, y + 132, 72, '#c81e1e', 800, '"Big Shoulders Display", Impact, sans-serif'); T('inside, every week', x + 256, y + 204, 30, '#1e2420', 600, '"Barlow Semi Condensed", Arial, sans-serif'); this.SG.posterB = U(x, y, 512, 256); }
    { const x = 1024, y = 768; g.fillStyle = '#5a3a22'; g.fillRect(x, y, 1024, 128); T('Baked fresh every morning', x + 512, y + 66, 64, '#f6e8c8', 400, 'Pacifico, cursive', 'center', 980); this.SG.bakeLine = U(x, y, 1024, 128); }
    { const x = 1024, y = 896; g.fillStyle = '#1e2420'; g.fillRect(x, y, 512, 128); T('ENTER', x + 256, y + 64, 70, '#7ef09a', 800); this.SG.enter = U(x, y, 512, 128);
      g.fillStyle = '#ffffff'; g.fillRect(x + 512, y, 512, 128); T('PUSH CARTS HERE', x + 768, y + 64, 50, MK_GREEN, 700); this.SG.push = U(x + 512, y, 512, 128); }
    return this.tex(c);
  },
  // the department names on the coloured band along the walls (each its own row, drawn to the band's own length)
  bandsAtlas() {
    const W = 2048, H = 1024, [c, g] = this.canvas(W, H);
    const bands = [['DAIRY', 12, 'Fresh from the farm'], ['BUTCHER SHOP', 12, 'Cut fresh daily'], ['COLD DRINKS · BEER & WINE', 14, ''], ['BAKERY', 8.5, ''], ['FRESH PRODUCE', 16.5, 'Local when we can'], ['THANK YOU FOR SHOPPING HARBOR FRESH', 16, '']];
    this.BD = {};
    bands.forEach(([s, L, sub], k) => {
      const y = k * 160;
      g.fillStyle = '#5d7a5a'; g.fillRect(0, y, W, 160); g.fillStyle = '#e8dcc0'; g.fillRect(0, y + 6, W, 3); g.fillRect(0, y + 151, W, 3);
      // (the canvas row stands for the whole band: squeeze the lettering to come out its real shape)
      const kx = (W / L) / 160;
      g.save(); g.translate(W / 2, y + 80); g.scale(kx, 1);
      g.fillStyle = '#ffffff'; g.font = `800 ${sub ? 82 : 92}px "Big Shoulders Display", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(s, 0, sub ? -12 : 4, (W - 60) / kx);
      if (sub) { g.fillStyle = '#f2e6c8'; g.font = '400 36px Pacifico, cursive'; g.fillText(sub, 0, 50, (W - 60) / kx); }
      g.restore();
      this.BD[s] = this.uvRect(W, H, 0, y, W, 160);
    });
    // the ice chest's word and the propane cage's sign (squeezed the same way)
    const word = (x, w, s2, bg, fg, kx) => { g.fillStyle = bg; g.fillRect(x, 960, w, 64); g.save(); g.translate(x + w / 2, 992); g.scale(kx, 1); g.fillStyle = fg; g.font = '800 54px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s2, 0, 3, (w - 20) / kx); g.restore(); };
    word(0, 512, 'ICE', '#2a6ac8', '#ffffff', 1.8); word(512, 1024, 'PROPANE EXCHANGE', '#ffffff', '#c81e1e', 2.3);
    this.BD.ice = this.uvRect(W, H, 0, 960, 512, 64); this.BD.propane = this.uvRect(W, H, 512, 960, 1024, 64);
    return this.tex(c);
  },
  // the name across the entrance tower: a leaf in a disc, HARBOR FRESH, and under it the line
  facadeTex() {
    const [c, g] = this.canvas(2048, 512);
    g.clearRect(0, 0, 2048, 512);
    g.fillStyle = '#5fbf6a'; g.beginPath(); g.arc(250, 240, 200, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(170, 330); g.bezierCurveTo(150, 190, 250, 110, 350, 120); g.bezierCurveTo(350, 230, 280, 320, 170, 330); g.fill();
    g.strokeStyle = '#5fbf6a'; g.lineWidth = 10; g.beginPath(); g.moveTo(180, 320); g.quadraticCurveTo(250, 230, 330, 140); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.beginPath(); g.moveTo(110, 360); g.quadraticCurveTo(170, 330, 230, 360); g.quadraticCurveTo(290, 390, 350, 360); g.quadraticCurveTo(380, 345, 400, 350); g.stroke();
    g.fillStyle = '#ffffff'; g.font = '800 250px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText('HARBOR FRESH', 500, 230, 1500);
    g.fillStyle = '#cfe8c8'; g.font = '600 70px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('F O O D   M A R K E T', 512, 430, 1400);
    const t = this.tex(c);
    return t;
  },
  // ---------- the store ----------
  build(M) {
    const R = { M, doors: [], lanes: [], belts: [] };
    this.list.push(R);
    // (nothing inside casts a shadow: the roof keeps the sun off it all anyway, and it saves drawing it all again
    // into the shadow maps)
    const add = (b, mat, shadow, parent = scene) => { const m = new THREE.Mesh(b.build(), mat); m.castShadow = shadow && parent === scene; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); parent.add(m); return m; };
    R.add = add;
    // inside: drawn when you're anywhere near (one group, hidden from further off)
    R.inside = new THREE.Group(); scene.add(R.inside);
    this.shell(M, R, add);
    this.vestibule(M, R, add);
    this.lot(M, R, add);
    this.interior(M, R, add);
    this.shelves(M, R, add);
    this.cases(M, R, add);
    this.produce(M, R, add);
    this.bakery(M, R, add);
    this.checkouts(M, R, add);
    this.carts(M, R);
  },
  // the outside: the walls (a block base, stucco above), the shop windows, the canopy along them, the tower with the
  // name, the parapet and the plant on the roof, the back door, the name again on the east end
  shell(M, R, add) {
    const B = M.bldg, Y = CURB, H = B.h, T = M.tower, V = M.vest;
    const st = new PBRBuilder(), bl = new PBRBuilder(), ex = new PBRBuilder(), gl = new PBRBuilder(), win = new PBRBuilder(), rf = new PBRBuilder();
    const tan = _c('#d9ccb4'), tanD = _c('#c9bba2'), block = _c('#9a9084'), dark = _c('#2b2f33'), mull = _c('#3a3e44'), green = _c('#33473a'), cream = _c('#ece4d2');
    const N = [0, 0, -1], S = [0, 0, 1], E = [1, 0, 0], Wv = [-1, 0, 0], UP = [0, 1, 0], DN = [0, -1, 0];
    const BASE = Y + 0.75;
    // a wall from (ax, az) to (bx, bz) facing n: the block base, the stucco over it, a reveal line, the cornice band
    const wall = (ax, az, bx, bz, n, y0 = 0, y1 = H) => {
      if (y0 < BASE) bl.quadOut([ax, y0, az], [bx, y0, bz], [bx, BASE, bz], [ax, BASE, az], block, RM.conc, n);
      st.quadOut([ax, Math.max(BASE, y0), az], [bx, Math.max(BASE, y0), bz], [bx, y1, bz], [ax, y1, az], tan, RM.stucco, n);
    };
    const o = 0.02;
    wall(B.x0, B.z0, B.x1, B.z0, N); wall(B.x0, B.z0, B.x0, B.z1, Wv); wall(B.x1, B.z0, B.x1, B.z1, E);
    // pilasters down the long walls and a darker band under the cornice
    for (let x = B.x0 + 6; x < B.x1 - 3; x += 6) { st.box(x - 0.3, x + 0.3, BASE, H, B.z0 - 0.18, B.z0, tanD, RM.stucco); }
    for (let z = B.z0 + 5; z < B.z1 - 2; z += 6) { st.box(B.x0 - 0.18, B.x0, BASE, H, z - 0.3, z + 0.3, tanD, RM.stucco); st.box(B.x1, B.x1 + 0.18, BASE, H, z - 0.3, z + 0.3, tanD, RM.stucco); }
    // the front: solid either end, the shop windows, the tower in the middle
    const w0a = B.x0 + 2.5, w0b = T.x0 - 1.0, w1a = T.x1 + 1.0, w1b = B.x1 - 2.5, wy0 = Y + 0.55, wy1 = Y + 2.95;
    this.win = [[w0a, w0b], [w1a, w1b]];
    for (const [a, b] of [[B.x0, w0a], [w0b, T.x0], [T.x1, w1a], [w1b, B.x1]]) wall(a, B.z1, b, B.z1, S);
    for (const [a, b] of this.win) {
      bl.quadOut([a, 0, B.z1], [b, 0, B.z1], [b, wy0, B.z1], [a, wy0, B.z1], block, RM.conc, S);
      st.quadOut([a, wy1, B.z1], [b, wy1, B.z1], [b, H, B.z1], [a, H, B.z1], tan, RM.stucco, S);
      // the glass in dark frames, a mullion every 2.4 m or so
      win.quadOut([a, wy0, B.z1 - 0.12], [b, wy0, B.z1 - 0.12], [b, wy1, B.z1 - 0.12], [a, wy1, B.z1 - 0.12], _c('#ffffff'), [0.05, 0.9], S);
      const n = Math.max(1, Math.round((b - a) / 2.4));
      for (let k = 0; k <= n; k++) { const x = lerp(a, b, k / n); ex.box(x - 0.05, x + 0.05, wy0, wy1, B.z1 - 0.16, B.z1 - 0.04, mull, RM.metal); }
      ex.box(a, b, wy0 - 0.06, wy0, B.z1 - 0.18, B.z1, mull, RM.metal); ex.box(a, b, wy1, wy1 + 0.08, B.z1 - 0.18, B.z1, mull, RM.metal);
      // the reveals round the opening
      ex.box(a - 0.02, a, wy0, wy1, B.z1 - 0.3, B.z1, tanD, RM.stucco); ex.box(b, b + 0.02, wy0, wy1, B.z1 - 0.3, B.z1, tanD, RM.stucco);
      // the canopy over them: a thin dark slab cantilevered out, lights under it
      ex.box(a - 1.0, b + 1.0, Y + 3.25, Y + 3.5, B.z1, B.z1 + 1.9, mull, RM.metal);
      for (let x = a; x <= b + 0.01; x += 3) gl.box(x - 0.12, x + 0.12, Y + 3.24, Y + 3.25, B.z1 + 0.9, B.z1 + 1.14, _c('#fff4dc'), [0, 0]);
      // the posters in the windows (on the inside of the glass)
      const pw = 1.7, ph = 0.85;
      for (const [px, k] of [[a + 1.4, 'posterA'], [b - 1.4 - pw, 'posterB']]) this.face(R.sg || (R.sg = new PBRBuilder()), S, [px, Y + 1.7, B.z1 - 0.16], pw, ph, _c('#ffffff'), [0.6, 0], this.SG[k]);
    }
    // a white cornice round the top, the parapet over it
    const cor = (a, b, c2, d) => ex.box(a, b, H - 0.35, H, c2, d, cream, RM.stucco);
    cor(B.x0 - 0.12, B.x1 + 0.12, B.z1, B.z1 + 0.12); cor(B.x0 - 0.12, B.x1 + 0.12, B.z0 - 0.12, B.z0); cor(B.x0 - 0.12, B.x0, B.z0, B.z1); cor(B.x1, B.x1 + 0.12, B.z0, B.z1);
    for (const [a, b, c2, d] of [[B.x0, B.x1, B.z0, B.z0 + 0.25], [B.x0, B.x1, B.z1 - 0.25, B.z1], [B.x0, B.x0 + 0.25, B.z0, B.z1], [B.x1 - 0.25, B.x1, B.z0, B.z1]]) st.box(a, b, H, H + 0.6, c2, d, tan, RM.stucco);
    // the roof: gravel, the plant on it, a hatch
    rf.quadOut([B.x0, H + 0.02, B.z0], [B.x1, H + 0.02, B.z0], [B.x1, H + 0.02, B.z1], [B.x0, H + 0.02, B.z1], _c('#9a968c'), RM.conc, UP);
    // (its underside, facing down: what keeps the sun off everything inside, in the shadow maps)
    ex.quadOut([B.x0, H, B.z0], [B.x1, H, B.z0], [B.x1, H, B.z1], [B.x0, H, B.z1], dark, RM.conc, DN);
    for (const [ux, uz, w2, d2] of [[0.18, 0.3, 2.4, 1.6], [0.32, 0.55, 2.4, 1.6], [0.5, 0.3, 3.2, 2.0], [0.7, 0.6, 2.4, 1.6], [0.86, 0.35, 2.0, 1.4]]) {
      const cx = lerp(B.x0, B.x1, ux), cz = lerp(B.z0, B.z1, uz);
      ex.box(cx - w2 / 2, cx + w2 / 2, H, H + 1.25, cz - d2 / 2, cz + d2 / 2, _c('#b8bcc0'), RM.metal);
      ex.cyl(cx - w2 * 0.22, cz, 0.42, 0.42, H + 1.25, H + 1.3, _c('#2a2c30'), RM.metal, 12); ex.cyl(cx + w2 * 0.22, cz, 0.42, 0.42, H + 1.25, H + 1.3, _c('#2a2c30'), RM.metal, 12);
    }
    ex.box(B.x0 + 8, B.x0 + 9.2, H, H + 0.5, B.z0 + 4, B.z0 + 5.2, _c('#8a8d90'), RM.metal);
    // the tower: dark green stucco, a cream cornice, standing proud of the front either side of the vestibule and over it
    const tz0 = B.z1 - 0.05, tz1 = B.z1 + 0.45, TH = T.h;
    for (const [a, b] of [[T.x0, V.x0], [V.x1, T.x1]]) {
      st.quadOut([a, 0, tz1], [b, 0, tz1], [b, TH, tz1], [a, TH, tz1], green, RM.stucco, S);
    }
    st.quadOut([V.x0, Y + 3.4, tz1], [V.x1, Y + 3.4, tz1], [V.x1, TH, tz1], [V.x0, TH, tz1], green, RM.stucco, S);
    st.quadOut([T.x0, 0, tz0], [T.x0, 0, tz1], [T.x0, TH, tz1], [T.x0, TH, tz0], green, RM.stucco, Wv);
    st.quadOut([T.x1, 0, tz0], [T.x1, 0, tz1], [T.x1, TH, tz1], [T.x1, TH, tz0], green, RM.stucco, E);
    st.quadOut([T.x0, H, B.z1 - 0.3], [T.x1, H, B.z1 - 0.3], [T.x1, TH, B.z1 - 0.3], [T.x0, TH, B.z1 - 0.3], green, RM.stucco, N);
    st.quadOut([T.x0, H, B.z1 - 0.3], [T.x0, H, tz0], [T.x0, TH, tz0], [T.x0, TH, B.z1 - 0.3], green, RM.stucco, Wv);
    st.quadOut([T.x1, H, B.z1 - 0.3], [T.x1, H, tz0], [T.x1, TH, tz0], [T.x1, TH, B.z1 - 0.3], green, RM.stucco, E);
    ex.box(T.x0 - 0.15, T.x1 + 0.15, TH, TH + 0.4, B.z1 - 0.45, tz1 + 0.15, cream, RM.stucco);
    ex.box(T.x0, T.x1, TH - 0.02, TH, B.z1 - 0.3, tz1, _c('#8a8680'), RM.conc);
    // (the opening the vestibule fills: the tower's soffit over it)
    ex.box(V.x0, V.x1, Y + 3.38, Y + 3.42, B.z1 - 0.3, tz1, green, RM.stucco);
    // the back door and the dock door, a light over each
    ex.box(B.x0 + 30, B.x0 + 33.4, 0, Y + 3.3, B.z0 - 0.06, B.z0, _c('#8a9096'), RM.metal);
    for (let y = 0.25; y < 3.3; y += 0.22) ex.box(B.x0 + 30, B.x0 + 33.4, Y + y, Y + y + 0.03, B.z0 - 0.08, B.z0 - 0.06, _c('#6a7076'), RM.metal);
    ex.box(B.x0 + 35, B.x0 + 36, 0, Y + 2.2, B.z0 - 0.05, B.z0, _c('#5a5e62'), RM.metal);
    for (const x of [B.x0 + 31.7, B.x0 + 35.5]) { ex.box(x - 0.2, x + 0.2, Y + 3.6, Y + 3.8, B.z0 - 0.35, B.z0, dark, RM.metal); gl.box(x - 0.16, x + 0.16, Y + 3.59, Y + 3.6, B.z0 - 0.32, B.z0 - 0.04, _c('#fff0d0'), [0, 0]); }
    add(st, this.extSt, true); add(bl, this.extBl, true); add(ex, this.ext, true); add(gl, this.glowB, false); add(rf, this.roof, false);
    const wm = add(win, this.shopGlass, false); wm.renderOrder = 2;
    if (R.sg) add(R.sg, this.signMat, false);
    // the names: across the tower, and on the east end over the avenue
    const ft = this.facadeTex(), fm = new THREE.MeshStandardMaterial({ map: ft, transparent: true, roughness: 0.4, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 0.35, depthWrite: false });
    this.signMats.push(fm);
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(13.2, 3.3), fm); m.position.set((T.x0 + T.x1) / 2, (H + TH) / 2 + 0.25, tz1 + 0.04); scene.add(m); }
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), fm); m.position.set(B.x1 + 0.2, Y + 4.9, (B.z0 + B.z1) / 2 + 4); m.rotation.y = Math.PI / 2; scene.add(m); }
    // (the letters stand out on little stand-offs: a dark slab behind the east one)
    { const pb = new PBRBuilder(); pb.box(B.x1 + 0.05, B.x1 + 0.15, Y + 3.5, Y + 6.3, (B.z0 + B.z1) / 2 + 4 - 5.3, (B.z0 + B.z1) / 2 + 4 + 5.3, green, RM.stucco); add(pb, this.ext, true); }
  },
  // the vestibule: glass both sides, a pair of sliding doors front and back with fixed glass either side, the roof
  // slab over it with its lights; the doors themselves are meshes of their own (they slide)
  vestibule(M, R, add) {
    const B = M.bldg, V = M.vest, Y = CURB, S = MK, dx0 = M.doorX - S.door / 2, dx1 = M.doorX + S.door / 2;
    const fr = new PBRBuilder(), gl = new PBRBuilder(), lt = new PBRBuilder(), mull = _c('#b8bec4'), white = _c('#ffffff'), green = _c('#33473a');
    const top = Y + 3.1;
    // the sides
    for (const x of [V.x0 + 0.075, V.x1 - 0.075]) {
      gl.quadOut([x, Y + 0.1, B.z1], [x, Y + 0.1, V.z1 - 0.1], [x, top, V.z1 - 0.1], [x, top, B.z1], white, [0.05, 0.9], [1, 0, 0]);
      for (const z of [B.z1 + 0.04, (B.z1 + V.z1) / 2, V.z1 - 0.06]) fr.box(x - 0.06, x + 0.06, Y, top, z - 0.04, z + 0.04, mull, RM.metal);
      fr.box(x - 0.06, x + 0.06, Y, Y + 0.12, B.z1, V.z1, mull, RM.metal); fr.box(x - 0.06, x + 0.06, top - 0.08, top, B.z1, V.z1, mull, RM.metal);
    }
    // (the tower's sides, seen through them)
    const tz0 = B.z1 - 0.05, tz1 = B.z1 + 0.45;
    fr.quadOut([V.x0, 0, tz0], [V.x0, 0, tz1], [V.x0, Y + 3.4, tz1], [V.x0, Y + 3.4, tz0], green, RM.stucco, [1, 0, 0]);
    fr.quadOut([V.x1, 0, tz0], [V.x1, 0, tz1], [V.x1, Y + 3.4, tz1], [V.x1, Y + 3.4, tz0], green, RM.stucco, [-1, 0, 0]);
    // front and back: the fixed glass either side of the doors, the transom over them, the operator's box and its sensor
    for (const z of [V.z1 - 0.06, B.z1 - 0.16]) {
      for (const [a, b] of [[V.x0 + 0.15, dx0], [dx1, V.x1 - 0.15]]) {
        gl.quadOut([a, Y + 0.12, z], [b, Y + 0.12, z], [b, top - 0.08, z], [a, top - 0.08, z], white, [0.05, 0.9], [0, 0, 1]);
        fr.box(a - 0.03, a + 0.03, Y, top, z - 0.05, z + 0.05, mull, RM.metal); fr.box(b - 0.04, b + 0.04, Y, top, z - 0.06, z + 0.06, mull, RM.metal);
        fr.box(a, b, Y, Y + 0.12, z - 0.05, z + 0.05, mull, RM.metal);
      }
      gl.quadOut([dx0, Y + 2.85, z], [dx1, Y + 2.85, z], [dx1, top - 0.08, z], [dx0, top - 0.08, z], white, [0.05, 0.9], [0, 0, 1]);
      fr.box(V.x0 + 0.15, V.x1 - 0.15, top - 0.08, top, z - 0.06, z + 0.06, mull, RM.metal);
      fr.box(dx0 - 0.1, dx1 + 0.1, Y + 2.58, Y + 2.85, z - 0.12, z + 0.12, mull, RM.metal);
      fr.box(M.doorX - 0.09, M.doorX + 0.09, Y + 2.52, Y + 2.58, z - 0.04, z + 0.04, _c('#1a1c1e'), [0.3, 0.2]);
    }
    // the roof slab, its fascia, the lights under it; the mat on the floor
    fr.box(V.x0 - 0.12, V.x1 + 0.12, top, Y + 3.4, B.z1, V.z1 + 0.15, _c('#ece4d2'), RM.stucco);
    for (const x of [V.x0 + 1.5, M.doorX, V.x1 - 1.5]) lt.box(x - 0.14, x + 0.14, top - 0.01, top, (B.z1 + V.z1) / 2 - 0.14, (B.z1 + V.z1) / 2 + 0.14, _c('#fff6e6'), [0, 0]);
    fr.box(V.x0 + 0.3, V.x1 - 0.3, Y, Y + 0.012, B.z1 + 0.15, V.z1 - 0.3, _c('#26282a'), [0.95, 0]);
    add(fr, this.ext, true); add(lt, this.glowB, false);
    const gm = add(gl, this.glass, false); gm.renderOrder = 2;
    // the doors: two leaves a pair, each a brushed frame round a full-height pane, the ENTER decal on the outer pair
    for (const D of M.doors) {
      const leaves = [];
      for (const side of [-1, 1]) {
        const w = S.door / 2, g = new THREE.Group(), lf = new PBRBuilder(), lg = new PBRBuilder();
        // (built from the leaf's middle, so it can slide either way)
        lf.box(-w / 2, -w / 2 + 0.06, 0, 2.55, -0.03, 0.03, mull, RM.metal); lf.box(w / 2 - 0.06, w / 2, 0, 2.55, -0.03, 0.03, mull, RM.metal);
        lf.box(-w / 2, w / 2, 0, 0.12, -0.03, 0.03, mull, RM.metal); lf.box(-w / 2, w / 2, 2.47, 2.55, -0.03, 0.03, mull, RM.metal);
        lg.quadOut([-w / 2 + 0.06, 0.12, 0], [w / 2 - 0.06, 0.12, 0], [w / 2 - 0.06, 2.47, 0], [-w / 2 + 0.06, 2.47, 0], white, [0.05, 0.9], [0, 0, 1]);
        const fm = new THREE.Mesh(lf.build(), this.ext), gm2 = new THREE.Mesh(lg.build(), this.glass); gm2.renderOrder = 2; fm.castShadow = true;
        g.add(fm, gm2);
        if (D.mk === 'out' && side < 0) { const sb = new PBRBuilder(); this.face(sb, [0, 0, 1], [-0.22, 1.25, 0.035], 0.44, 0.11, white, [0.5, 0], this.SG.enter); this.face(sb, [0, 0, -1], [0.22, 1.25, -0.035], 0.44, 0.11, white, [0.5, 0], this.SG.enter); g.add(new THREE.Mesh(sb.build(), this.signMat)); }
        const cx = M.doorX + side * w / 2;
        g.position.set(cx, Y, D.z); scene.add(g);
        leaves.push({ g, cx, side });
      }
      R.doors.push({ D, leaves, open: 0 });
    }
  },
  // the lot's furniture: bollards before the doors, the ice chest and the propane cage, the bench and the bin, the
  // cart corral with its sign
  lot(M, R, add) {
    const B = M.bldg, Y = CURB, pb = new PBRBuilder(), wire = new PBRBuilder(), steel = _c('#9aa0a6'), green = _c(MK_GREEN), white = _c('#f2f2ee');
    for (const b of M.bollards) { pb.cyl(b.x, b.z, 0.15, 0.15, Y, Y + 1.0, _c('#e8c21e'), [0.5, 0.1], 12); pb.cyl(b.x, b.z, 0.155, 0.13, Y + 1.0, Y + 1.08, _c('#e8c21e'), [0.5, 0.1], 12); pb.cyl(b.x, b.z, 0.152, 0.152, Y + 0.7, Y + 0.78, _c('#2a2c30'), [0.5, 0.1], 12); }
    // the ice chest: a white freezer with the word on its doors
    { const I = M.ice; pb.box(I.x0, I.x1, Y, Y + 1.15, I.z0, I.z1, white, [0.35, 0.1]); pb.box(I.x0, I.x1, Y, Y + 0.12, I.z0, I.z1, _c('#2a2c30'), RM.metal);
      pb.box(I.x0 + 0.05, I.x1 - 0.05, Y + 0.95, Y + 1.0, I.z1, I.z1 + 0.01, _c('#2a6ac8'), [0.4, 0.1]);
      this.face(R.lb || (R.lb = new PBRBuilder()), [0, 0, 1], [I.x0 + 0.2, Y + 0.3, I.z1 + 0.012], I.x1 - I.x0 - 0.4, 0.5, white, [0.4, 0], this.BD.ice); }
    // the propane cage: a steel frame round a mesh, the tanks inside it
    { const P = M.propane, h = Y + 1.6;
      for (const [x, z] of [[P.x0, P.z0], [P.x1, P.z0], [P.x0, P.z1], [P.x1, P.z1]]) pb.box(x - 0.03, x + 0.03, Y, h, z - 0.03, z + 0.03, steel, RM.metal);
      pb.box(P.x0, P.x1, h - 0.04, h, P.z0, P.z1, steel, RM.metal); pb.box(P.x0, P.x1, Y + 0.78, Y + 0.82, P.z0, P.z1, steel, RM.metal);
      for (const [a, b, c2, d, n] of [[P.x0, P.x1, P.z1, P.z1, [0, 0, 1]], [P.x0, P.x0, P.z0, P.z1, [-1, 0, 0]], [P.x1, P.x1, P.z0, P.z1, [1, 0, 0]]]) {
        const L = Math.hypot(b - a, d - c2), uv = [0, 0, L / 0.24, (h - Y) / 0.24];
        wire.quad([a, Y, c2], [b, Y, d], [b, h, d], [a, h, c2], white, RM.metal, [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]);
      }
      for (let k = 0; k < 6; k++) { const x = P.x0 + 0.3 + (k % 3) * 0.75, y = k < 3 ? Y : Y + 0.82; pb.cyl(x, (P.z0 + P.z1) / 2, 0.15, 0.15, y + 0.02, y + 0.5, white, [0.4, 0.2], 12); pb.cyl(x, (P.z0 + P.z1) / 2, 0.1, 0.05, y + 0.5, y + 0.62, white, [0.4, 0.2], 10); pb.cyl(x, (P.z0 + P.z1) / 2, 0.04, 0.04, y + 0.62, y + 0.7, _c('#2a6ac8'), RM.metal, 8); }
      this.face(R.lb, [0, 0, 1], [P.x0 + 0.15, Y + 1.25, P.z1 + 0.02], P.x1 - P.x0 - 0.3, 0.3, white, [0.4, 0], this.BD.propane); }
    // the bench and the bin
    { const b = M.bench; pb.box(b.x - 0.9, b.x + 0.9, Y + 0.42, Y + 0.47, b.z - 0.22, b.z + 0.22, _c('#7a5a3a'), RM.wood); pb.box(b.x - 0.9, b.x + 0.9, Y + 0.5, Y + 0.85, b.z + 0.2, b.z + 0.25, _c('#7a5a3a'), RM.wood);
      for (const x of [b.x - 0.75, b.x + 0.75]) pb.box(x - 0.04, x + 0.04, Y, Y + 0.85, b.z - 0.2, b.z + 0.25, _c('#2a2c30'), RM.metal);
      pb.cyl(M.bin.x, M.bin.z, 0.28, 0.28, Y, Y + 0.95, green, [0.5, 0.2], 14); pb.cyl(M.bin.x, M.bin.z, 0.3, 0.3, Y + 0.95, Y + 1.0, _c('#2a2c30'), RM.metal, 14); }
    // the corral: a rail on each side, the end closed, the sign over it
    { const C = M.corral, x0 = C.x - 2.6, x1 = C.x + 2.6, z0 = C.z - 0.62, z1 = C.z + 0.62;
      for (const z of [z0, z1]) { for (const x of [x0, C.x, x1]) pb.cyl(x, z, 0.035, 0.035, Y, Y + 1.0, steel, RM.metal, 8); pb.box(x0, x1, Y + 0.95, Y + 1.0, z - 0.03, z + 0.03, steel, RM.metal); pb.box(x0, x1, Y + 0.45, Y + 0.5, z - 0.03, z + 0.03, steel, RM.metal); }
      pb.box(x1 - 0.03, x1 + 0.03, Y + 0.45, Y + 1.0, z0, z1, steel, RM.metal);
      for (const z of [z0, z1]) pb.cyl(x1, z, 0.04, 0.04, Y + 1.0, Y + 2.3, steel, RM.metal, 8);
      pb.box(x1 - 0.04, x1 + 0.04, Y + 1.7, Y + 2.3, z0, z1, green, [0.5, 0]);
      const ls = new PBRBuilder();
      this.face(ls, [1, 0, 0], [x1 + 0.045, Y + 1.72, z1 - 0.02], z1 - z0 - 0.04, 0.56, white, [0.5, 0], this.SG.corral);
      this.face(ls, [-1, 0, 0], [x1 - 0.045, Y + 1.72, z0 + 0.02], z1 - z0 - 0.04, 0.56, white, [0.5, 0], this.SG.corral);
      add(ls, this.signMat, false); }
    add(pb, this.ext, true);
    add(wire, this.cartWire, false);
    add(R.lb, this.bandMat, false);
  },
  // inside: the floor (tiles, planks under the produce), the open dark ceiling with its trusses and ducts, the walls
  // with the department names on their green band, the long lights hung over every aisle, the aisle signs
  interior(M, R, add) {
    const I = M.inner, B = M.bldg, V = M.vest, Y = CURB, C = M.ceil, x0 = M.x0, z0 = M.z0, G = R.inside;
    const fl = new PBRBuilder(), wd = new PBRBuilder(), inr = new PBRBuilder(), lt = new PBRBuilder(), bd = new PBRBuilder(), sg = new PBRBuilder();
    const UP = [0, 1, 0], DN = [0, -1, 0], wallC = _c('#ebe5d8'), white = _c('#ffffff'), dark = _c('#2a2d32'), house = _c('#3a3d42');
    const P = M.prodZone;
    for (const [a, b, c, d] of [[I.x0, P.x0, I.z0, I.z1], [P.x0, I.x1, I.z0, P.z0], [P.x0, I.x1, P.z1, I.z1]]) fl.quadOut([a, Y + 0.005, c], [b, Y + 0.005, c], [b, Y + 0.005, d], [a, Y + 0.005, d], white, [0.16, 0], UP);
    wd.quadOut([P.x0, Y + 0.006, P.z0], [P.x1, Y + 0.006, P.z0], [P.x1, Y + 0.006, P.z1], [P.x0, Y + 0.006, P.z1], white, [0.45, 0], UP);
    // (a dark border where the planks meet the tiles)
    for (const [a, b, c, d] of [[P.x0, P.x1, P.z0 - 0.06, P.z0], [P.x0, P.x1, P.z1, P.z1 + 0.06], [P.x0 - 0.06, P.x0, P.z0, P.z1]]) inr.box(a, b, Y, Y + 0.008, c, d, _c('#4a3a2a'), [0.4, 0]);
    // the ceiling, the trusses' bottom chords every 2.4 m, the ducts
    inr.quadOut([I.x0, C, I.z0], [I.x1, C, I.z0], [I.x1, C, I.z1], [I.x0, C, I.z1], dark, [0.9, 0], DN);
    for (let z = I.z0 + 2.4; z < I.z1 - 1; z += 2.4) { inr.box(I.x0, I.x1, C - 0.5, C - 0.44, z - 0.05, z + 0.05, _c('#33363b'), RM.metal); for (let x = I.x0 + 1.2; x < I.x1 - 1.2; x += 2.4) { this.tube(inr, [x, C - 0.47, z], [x + 1.2, C - 0.02, z], 0.025, _c('#33363b'), RM.metal); this.tube(inr, [x + 1.2, C - 0.02, z], [x + 2.4, C - 0.47, z], 0.025, _c('#33363b'), RM.metal); } }
    for (const dz of [12.5, 25.5]) this.hcyl(inr, I.x0 + 1, I.x1 - 1, C - 1.05, z0 + dz, 0.38, _c('#9aa0a6'), RM.metal, 12);
    // the walls: the back, the ends, the front round its windows and the doors
    inr.quadOut([I.x0, Y, I.z0], [I.x1, Y, I.z0], [I.x1, C, I.z0], [I.x0, C, I.z0], wallC, RM.stucco, [0, 0, 1]);
    inr.quadOut([I.x0, Y, I.z0], [I.x0, Y, I.z1], [I.x0, C, I.z1], [I.x0, C, I.z0], wallC, RM.stucco, [1, 0, 0]);
    inr.quadOut([I.x1, Y, I.z0], [I.x1, Y, I.z1], [I.x1, C, I.z1], [I.x1, C, I.z0], wallC, RM.stucco, [-1, 0, 0]);
    const zf = I.z1, wy0 = Y + 0.55, wy1 = Y + 2.95, Fz = [0, 0, -1];
    const [[w0a, w0b], [w1a, w1b]] = this.win;
    for (const [a, b] of [[I.x0, w0a], [w0b, V.x0], [V.x1, w1a], [w1b, I.x1]]) inr.quadOut([a, Y, zf], [b, Y, zf], [b, C, zf], [a, C, zf], wallC, RM.stucco, Fz);
    for (const [a, b] of [[w0a, w0b], [w1a, w1b]]) { inr.quadOut([a, Y, zf], [b, Y, zf], [b, wy0, zf], [a, wy0, zf], wallC, RM.stucco, Fz); inr.quadOut([a, wy1, zf], [b, wy1, zf], [b, C, zf], [a, C, zf], wallC, RM.stucco, Fz); }
    inr.quadOut([V.x0, Y + 3.1, zf], [V.x1, Y + 3.1, zf], [V.x1, C, zf], [V.x0, C, zf], wallC, RM.stucco, Fz);
    // a dark skirting all round
    for (const [a, b, c, d] of [[I.x0, I.x1, I.z0, I.z0 + 0.02], [I.x0, I.x0 + 0.02, I.z0, I.z1], [I.x1 - 0.02, I.x1, I.z0, I.z1]]) inr.box(a, b, Y, Y + 0.12, c, d, house, [0.5, 0]);
    // the green band with the department names (the gaps between them plain band)
    const plain = this.BD['DAIRY'], pu = [plain[0], plain[1], plain[0] + 0.004, plain[3]];
    const band = (n, O, L, y, key) => this.face(bd, n, O, L, 1.0, white, [0.6, 0], key ? this.BD[key] : pu);
    const back = [[4, 16, 'DAIRY'], [17, 29, 'BUTCHER SHOP'], [30, 44, 'COLD DRINKS · BEER & WINE'], [47, 55.5, 'BAKERY']];
    let bx = I.x0;
    for (const [a, b, key] of back) { const xa = x0 + a, xb = x0 + b; if (xa > bx + 0.01) band([0, 0, 1], [bx, Y + 2.5, I.z0 + 0.01], xa - bx, 0, null); band([0, 0, 1], [xa, Y + 2.5, I.z0 + 0.01], xb - xa, 0, key); bx = xb; }
    if (I.x1 > bx + 0.01) band([0, 0, 1], [bx, Y + 2.5, I.z0 + 0.01], I.x1 - bx, 0, null);
    band([-1, 0, 0], [I.x1 - 0.01, Y + 2.5, z0 + 8.5], 16.5, 0, 'FRESH PRODUCE');
    band([0, 0, -1], [I.x0 + 17.2, Y + 3.5, zf - 0.01], 16, 0, 'THANK YOU FOR SHOPPING HARBOR FRESH');
    // the lights: a long strip down every aisle, across the back, the front and over the checkouts, each hung on cables
    const strip = (ax, az, bx2, bz, y = Y + 4.3) => {
      const alongX = Math.abs(bx2 - ax) > Math.abs(bz - az), w = 0.05;
      if (alongX) { lt.box(ax, bx2, y - 0.03, y, az - w, az + w, _c('#f6fbff'), [0, 0]); inr.box(ax, bx2, y, y + 0.06, az - 0.08, az + 0.08, house, RM.metal); for (let x = ax + 0.6; x < bx2; x += 4) inr.box(x - 0.006, x + 0.006, y + 0.06, C, az - 0.006, az + 0.006, house, RM.metal); }
      else { lt.box(ax - w, ax + w, y - 0.03, y, az, bz, _c('#f6fbff'), [0, 0]); inr.box(ax - 0.08, ax + 0.08, y, y + 0.06, az, bz, house, RM.metal); for (let z = az + 0.6; z < bz; z += 4) inr.box(ax - 0.006, ax + 0.006, y + 0.06, C, z - 0.006, z + 0.006, house, RM.metal); }
    };
    for (const A of M.aisles) strip(A.cx, A.z0 + 0.4, A.cx, A.z1 - 0.4);
    strip(I.x0 + 1, z0 + 5.3, x0 + 46, z0 + 5.3); strip(I.x0 + 1, z0 + 24.1, x0 + 33, z0 + 24.1); strip(I.x0 + 1, z0 + 27.9, x0 + 21, z0 + 27.9); strip(x0 + 21.5, z0 + 31.6, x0 + 41, z0 + 31.6);
    strip(I.x1 - 1.7, z0 + 8.5, I.x1 - 1.7, z0 + 25);
    // over the produce: pendants, a warmer light
    for (const T of M.produce) for (const dx of [-0.9, 0.9]) {
      const cx = (T.x0 + T.x1) / 2 + dx, cz = (T.z0 + T.z1) / 2;
      inr.cyl(cx, cz, 0.36, 0.1, Y + 3.0, Y + 3.32, _c('#2f4a3a'), RM.metal, 16, false); inr.box(cx - 0.006, cx + 0.006, Y + 3.32, C, cz - 0.006, cz + 0.006, house, RM.metal);
      lt.cyl(cx, cz, 0.3, 0.3, Y + 3.04, Y + 3.05, _c('#ffe6c0'), [0, 0], 16);
    }
    // the aisle signs: a board at the front end of each aisle, both faces, hung on two rods
    for (const A of M.aisles) {
      const z = A.z1 - 1.1, cx = A.cx, y0 = Y + 3.2, y1 = Y + 4.1;
      inr.box(cx - 1.22, cx + 1.22, y0 - 0.02, y1 + 0.02, z - 0.04, z + 0.04, _c('#1f3a2a'), [0.5, 0.1]);
      this.face(sg, [0, 0, 1], [cx - 1.2, y0, z + 0.045], 2.4, 0.9, white, [0.5, 0], this.SG.aisle[A.k]);
      this.face(sg, [0, 0, -1], [cx + 1.2, y0, z - 0.045], 2.4, 0.9, white, [0.5, 0], this.SG.aisle[A.k]);
      for (const dx of [-0.9, 0.9]) inr.box(cx + dx - 0.008, cx + dx + 0.008, y1, C, z - 0.008, z + 0.008, house, RM.metal);
    }
    add(fl, this.floorMat, false, G); add(wd, this.woodMat, false, G); add(inr, this.inMat, true, G); add(lt, this.glowB, false, G); add(bd, this.bandMat, false, G); add(sg, this.signMat, false, G);
  },
  // ---------- the shelving ----------
  // a box in a face's frame (u along it, o out of it toward you; every frame here is square to the streets)
  slab(B, F, u0, u1, o0, o1, y0, y1, col, rm = [0.5, 0.1]) {
    const ax = F.ax + F.tx * u0 + F.nx * o0, az = F.az + F.tz * u0 + F.nz * o0, bx = F.ax + F.tx * u1 + F.nx * o1, bz = F.az + F.tz * u1 + F.nz * o1;
    B.box(Math.min(ax, bx), Math.max(ax, bx), y0, y1, Math.min(az, bz), Math.max(az, bz), col, rm);
  },
  // goods along a shelf: the category's facings in turn from somewhere in its row, each a box with its picture on
  // the front, standing on y0, none taller than the space, their fronts d0 behind the edge and running back to d1
  goods(B, F, cat, u0, u1, y0, ymax, d0, d1, Rn) {
    const A = this.atlas, L = A.rows[cat], WH = _c('#ffffff'), wu = A.white;
    if (!L || !L.length) return;
    const P = (u, o, y) => [F.ax + F.tx * u + F.nx * o, y, F.az + F.tz * u + F.nz * o];
    const hmax = ymax - y0;
    let i = Math.floor(Rn() * L.length), u = u0, miss = 0;
    while (u < u1 - 0.05 && miss < L.length) {
      const f = L[i % L.length]; i++;
      if (f.h > hmax || u + f.w > u1) { miss++; continue; }
      miss = 0;
      const y1 = y0 + f.h, ua = f.px0 / MK_AT, ub = f.px1 / MK_AT, va = 1 - f.yb / MK_AT, vb = 1 - (f.yb - f.hpx) / MK_AT;
      B.quad(P(u, -d0, y0), P(u + f.w, -d0, y0), P(u + f.w, -d0, y1), P(u, -d0, y1), WH, [0.45, 0], [ua, va], [ub, va], [ub, vb], [ua, vb]);
      B.quad(P(u, -d1, y0), P(u, -d0, y0), P(u, -d0, y1), P(u, -d1, y1), f.side, [0.5, 0], wu, wu, wu, wu);
      B.quad(P(u + f.w, -d0, y0), P(u + f.w, -d1, y0), P(u + f.w, -d1, y1), P(u + f.w, -d0, y1), f.side, [0.5, 0], wu, wu, wu, wu);
      B.quad(P(u, -d0, y1), P(u + f.w, -d0, y1), P(u + f.w, -d1, y1), P(u, -d1, y1), f.top, [0.5, 0], wu, wu, wu, wu);
      u += f.w + 0.006;
    }
  },
  // a run of shelves along a face: the decks (white steel) with the price strip on each edge, the goods on them,
  // the uprights at the back every 1.22 m
  shelfRun(st, pr, F, len, Y, cat, LV, depth, H, Rn) {
    const P = (u, o, y) => [F.ax + F.tx * u + F.nx * o, y, F.az + F.tz * u + F.nz * o];
    const n = [F.nx, 0, F.nz], deck = _c('#e9e9e5'), upr = _c('#55585d'), white = _c('#ffffff'), A = this.atlas;
    for (let i = 0; i < LV.length; i++) {
      const y = Y + LV[i], ymax = Y + (i + 1 < LV.length ? LV[i + 1] - 0.04 : H - 0.02);
      if (i > 0) this.slab(st, F, 0, len, -depth, 0, y - 0.03, y, deck);
      const l0 = i > 0 ? y - 0.045 : y - 0.05, l1 = i > 0 ? y + 0.012 : y;
      const off = Math.floor(Rn() * 8) / 8;
      this.face(pr, n, P(0, 0.012, l0), len, l1 - l0, white, [0.4, 0], [off, A.strip[0], off + len / 1.4, A.strip[1]]);
      this.goods(pr, F, cat, 0.02, len - 0.02, y, ymax, 0.03, depth - 0.03, Rn);
      // (now and then a yellow offer flag sticking out of the edge)
      if (Rn() < 0.35) { const u = 0.3 + Rn() * (len - 0.6), wu = [A.white[0], A.white[1], A.white[0], A.white[1]], yel = _c('#f6d21e'); this.face(pr, [F.tx, 0, F.tz], P(u, 0.112, y - 0.12), 0.1, 0.1, yel, [0.4, 0], wu); this.face(pr, [-F.tx, 0, -F.tz], P(u, 0.012, y - 0.12), 0.1, 0.1, yel, [0.4, 0], wu); }
    }
    const nU = Math.max(1, Math.round(len / 1.22));
    for (let k = 0; k <= nU; k++) { const u = k * len / nU; this.slab(st, F, u - 0.02, u + 0.02, -depth - 0.005, -depth + 0.03, Y + 0.12, Y + H, upr); }
  },
  // glass-door cases along a face (the frozen aisle, the cold drinks): the cabinet, the shelves inside with the goods
  // lit from the mullions, the doors' frames and glass and their handles
  freezerRun(st, pr, gl, lt, F, len, Y, depth, Rn, cat = 'frozen', H = 2.05) {
    const P = (u, o, y) => [F.ax + F.tx * u + F.nx * o, y, F.az + F.tz * u + F.nz * o];
    const n = [F.nx, 0, F.nz], frame = _c('#25272b'), inner = _c('#dfe6ea'), white = _c('#ffffff'), steel = _c('#c8ccd0');
    const nd = Math.max(1, Math.round(len / 0.76)), dw = len / nd, top = Y + H - 0.13;
    this.slab(st, F, 0, len, -depth, 0, Y, Y + 0.18, frame);
    this.slab(st, F, 0, len, -depth, 0, top, Y + H, frame);
    this.face(st, n, P(0, -depth + 0.01, Y + 0.18), len, top - Y - 0.18, inner, [0.4, 0]);
    const lv = [0.18, 0.55, 0.92, 1.29, 1.66].filter(v => Y + v < top - 0.2);
    lv.forEach((v, i) => {
      if (i > 0) this.slab(st, F, 0, len, -depth + 0.02, -0.08, Y + v - 0.02, Y + v, _c('#c4c8cc'), RM.metal);
      const ymax = i + 1 < lv.length ? Y + lv[i + 1] - 0.04 : top - 0.03;
      this.goods(pr, F, cat, 0.03, len - 0.03, Y + v, ymax, 0.1, depth - 0.04, Rn);
    });
    for (let k = 0; k <= nd; k++) {
      const u = k * dw;
      this.slab(st, F, u - 0.03, u + 0.03, -0.07, 0.0, Y + 0.18, top, frame);
      for (const du of k > 0 && k < nd ? [-0.045, 0.035] : k === 0 ? [0.035] : [-0.045]) this.slab(lt, F, u + du, u + du + 0.012, -0.11, -0.07, Y + 0.22, top - 0.04, _c('#eef6ff'), [0, 0]);
    }
    for (let k = 0; k < nd; k++) {
      const u = k * dw;
      this.face(gl, n, P(u + 0.03, -0.035, Y + 0.18), dw - 0.06, top - Y - 0.18, white, [0.05, 0.9]);
      this.slab(st, F, u + 0.03, u + dw - 0.03, -0.045, -0.02, Y + 0.18, Y + 0.24, frame); this.slab(st, F, u + 0.03, u + dw - 0.03, -0.045, -0.02, top - 0.05, top, frame);
      const hu = u + (k % 2 ? 0.09 : dw - 0.09);
      this.slab(st, F, hu - 0.014, hu + 0.014, 0.0, 0.05, Y + 0.75, Y + 1.55, steel, RM.metal);
    }
    // a lit header over the doors
    this.slab(lt, F, 0.05, len - 0.05, 0.0, 0.012, top + 0.02, top + 0.06, _c('#d8f0ff'), [0, 0]);
  },
  // the endcaps: three shelves facing out of each end of a gondola, stocked with whatever's on offer, a header board
  endcap(st, pr, sg, o, end, Y, Rn) {
    const E = 0.6, H = MK.gH, panel = _c('#d6d2c8'), white = _c('#ffffff');
    const zf = end < 0 ? o.z0 : o.z1, zb = zf - end * E;
    st.box(o.x0, o.x1, Y + 0.12, Y + H, Math.min(zb, zb + end * 0.03), Math.max(zb, zb + end * 0.03), panel, [0.7, 0]);
    for (const x of [o.x0, o.x1 - 0.03]) st.box(x, x + 0.03, Y + 0.12, Y + H, Math.min(zf, zb), Math.max(zf, zb), panel, [0.7, 0]);
    st.box(o.x0, o.x1, Y, Y + 0.12, Math.min(zf, zb), Math.max(zf, zb), _c('#3a3d42'), [0.6, 0.1]);
    const F = { ax: (end < 0 ? o.x1 : o.x0) + end * 0.03, az: zf, tx: end, tz: 0, nx: 0, nz: end };
    const cat = ['snacks', 'drinks', 'pantry', 'breakfast', 'household', 'baking', 'snacks', 'drinks'][Math.floor(Rn() * 8)];
    this.shelfRun(st, pr, F, o.x1 - o.x0 - 0.06, Y, cat, [0.12, 0.62, 1.12], 0.54, H, Rn);
    // the header board on top
    const k = Math.floor(Rn() * this.SG.ends.length), hz = zf - end * 0.04;
    st.box(o.x0, o.x1, Y + H + 0.02, Y + H + 0.42, Math.min(hz, hz - end * 0.03), Math.max(hz, hz - end * 0.03), _c('#2a2c30'), [0.5, 0.1]);
    this.face(sg, [0, 0, end], [end < 0 ? o.x1 - 0.02 : o.x0 + 0.02, Y + H + 0.04, hz + end * 0.002], o.x1 - o.x0 - 0.04, 0.36, white, [0.5, 0], this.SG.ends[k]);
  },
  shelves(M, R, add) {
    const Y = CURB, S = MK, G = R.inside, Rn = mulberry32(31);
    const st = new PBRBuilder(), pr = new PBRBuilder(), gl = new PBRBuilder(), lt = new PBRBuilder(), sg = new PBRBuilder();
    const panel = _c('#d6d2c8'), base = _c('#3a3d42'), cats = M.aisles.map(a => a.cat);
    for (const o of M.gondolas) {
      const cx = (o.x0 + o.x1) / 2, E = 0.6, len = o.z1 - o.z0 - 2 * E;
      st.box(o.x0, o.x1, Y, Y + 0.12, o.z0, o.z1, base, [0.6, 0.1]);
      st.box(cx - 0.03, cx + 0.03, Y + 0.12, Y + S.gH, o.z0 + E, o.z1 - E, panel, [0.7, 0]);
      st.box(cx - 0.05, cx + 0.05, Y + S.gH, Y + S.gH + 0.04, o.z0, o.z1, base, [0.5, 0.2]);
      for (const side of [-1, 1]) {
        const cat = cats[o.g + (side > 0 ? 1 : 0)], xf = side < 0 ? o.x0 : o.x1;
        const F = { ax: xf, az: side < 0 ? o.z0 + E : o.z1 - E, tx: 0, tz: -side, nx: side, nz: 0 };
        if (cat === 'frozen') this.freezerRun(st, pr, gl, lt, F, len, Y, 0.57, Rn);
        else this.shelfRun(st, pr, F, len, Y, cat, [0.12, 0.5, 0.88, 1.26, 1.64], 0.57, S.gH, Rn);
      }
      for (const end of [-1, 1]) this.endcap(st, pr, sg, o, end, Y, Rn);
    }
    // the wall shelving along the west wall: taller, aisle 1's other side
    { const W = M.wallShelf;
      st.box(W.x0, W.x1, Y, Y + 0.12, W.z0, W.z1, base, [0.6, 0.1]); st.box(W.x0, W.x0 + 0.06, Y + 0.12, Y + 2.2, W.z0, W.z1, panel, [0.7, 0]);
      st.box(W.x0, W.x1, Y + 2.2, Y + 2.26, W.z0, W.z1, base, [0.5, 0.2]);
      this.shelfRun(st, pr, { ax: W.x1, az: W.z1, tx: 0, tz: -1, nx: 1, nz: 0 }, W.z1 - W.z0, Y, cats[0], [0.12, 0.52, 0.92, 1.32, 1.72], 0.64, 2.2, Rn); }
    const G2 = G;
    add(st, this.inMat, true, G2); add(pr, this.prodMat, false, G2); add(lt, this.glowB, false, G2); add(sg, this.signMat, false, G2);
    const gm = add(gl, this.frost, false, G2); gm.renderOrder = 2;
  },
  // ---------- the cases along the back: the dairy and the meat open-fronted, the drinks behind glass doors ----------
  cases(M, R, add) {
    const Y = CURB, G = R.inside, Rn = mulberry32(47);
    const st = new PBRBuilder(), pr = new PBRBuilder(), gl = new PBRBuilder(), lt = new PBRBuilder();
    const black = _c('#1c1d20'), steel = _c('#9aa0a6'), inner = _c('#e6e9ec'), white = _c('#ffffff'), A = this.atlas;
    for (const c of M.coolers) {
      const len = c.x1 - c.x0, depth = c.z1 - c.z0, F = { ax: c.x0, az: c.z1, tx: 1, tz: 0, nx: 0, nz: 1 }, n = [0, 0, 1];
      const P = (u, o, y) => [F.ax + F.tx * u + F.nx * o, y, F.az + F.tz * u + F.nz * o];
      if (c.doors) { this.freezerRun(st, pr, gl, lt, F, len, Y, depth - 0.02, Rn, 'cold', 2.2); continue; }
      st.box(c.x0, c.x0 + 0.06, Y, Y + 2.2, c.z0, c.z1, black, [0.4, 0.2]); st.box(c.x1 - 0.06, c.x1, Y, Y + 2.2, c.z0, c.z1, black, [0.4, 0.2]);
      this.slab(st, F, 0, len, -depth, 0.03, Y + 1.95, Y + 2.2, black, [0.4, 0.2]);
      this.slab(lt, F, 0.08, len - 0.08, -0.22, -0.12, Y + 1.94, Y + 1.95, _c('#f6fbff'), [0, 0]);
      this.slab(st, F, 0, len, -depth + 0.25, 0.0, Y, Y + 0.5, black, [0.4, 0.2]);
      this.slab(st, F, 0, len, -0.02, 0.006, Y, Y + 0.14, steel, RM.metal);
      this.slab(st, F, 0, len, -0.08, 0.0, Y + 0.44, Y + 0.5, _c('#2e3034'), RM.metal);
      this.face(st, n, P(0, -depth + 0.02, Y + 0.5), len, 1.45, inner, [0.4, 0]);
      const lvs = [[0.5, -0.06], [0.86, -0.16], [1.2, -0.26], [1.54, -0.36]];
      lvs.forEach(([v, fe], i) => {
        const y = Y + v, ymax = i + 1 < lvs.length ? Y + lvs[i + 1][0] - 0.05 : Y + 1.9;
        if (i > 0) { this.slab(st, F, 0.06, len - 0.06, -depth + 0.02, fe, y - 0.025, y, _c('#d4d8dc'), RM.metal); this.slab(lt, F, 0.1, len - 0.1, fe - 0.06, fe - 0.03, y - 0.03, y - 0.025, _c('#f6fbff'), [0, 0]); }
        const off = Math.floor(Rn() * 8) / 8;
        this.face(pr, n, P(0.06, fe + 0.01, y - 0.04), len - 0.12, 0.052, white, [0.4, 0], [off, A.strip[0], off + (len - 0.12) / 1.4, A.strip[1]]);
        this.goods(pr, F, c.cat, 0.08, len - 0.08, y, ymax, -fe + 0.02, depth - 0.05, Rn);
      });
    }
    add(st, this.inMat, true, G); add(pr, this.prodMat, false, G); add(lt, this.glowB, false, G);
    const gm = add(gl, this.frost, false, G); gm.renderOrder = 2;
  },
  // ---------- the produce ----------
  // a painted pile for each kind (the bins' slopes), 256 px a tile, four by four
  produceTex() {
    const [c, g] = this.canvas(1024, 1024), R = mulberry32(3);
    MK_PRODUCE.forEach(([n, , cols, r, e], k) => {
      const x0 = (k % 4) * 256, y0 = Math.floor(k / 4) * 256, rp = Math.max(6, r * 190);
      g.save(); g.beginPath(); g.rect(x0, y0, 256, 256); g.clip();
      g.fillStyle = _c(cols[0]).multiplyScalar(0.35).getStyle(); g.fillRect(x0, y0, 256, 256);
      for (let layer = 0; layer < 3; layer++) {
        const step = rp * (e > 1.2 ? 1.2 : 1.6);
        for (let yy = y0 - rp; yy < y0 + 256 + rp; yy += step * 0.8) for (let xx = x0 - rp + (layer * step) / 3; xx < x0 + 256 + rp; xx += step) {
          const px = xx + (R() - 0.5) * rp * 0.6, py = yy + (R() - 0.5) * rp * 0.6, rr = rp * (0.85 + R() * 0.3), col = cols[Math.floor(R() * cols.length)];
          const gr = g.createRadialGradient(px - rr * 0.35, py - rr * 0.4, rr * 0.1, px, py, rr * 1.05);
          gr.addColorStop(0, _c(col).lerp(_c('#ffffff'), 0.35).getStyle()); gr.addColorStop(0.55, col); gr.addColorStop(1, _c(col).multiplyScalar(0.45).getStyle());
          g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, rr * Math.min(e, 1.6), rr, e > 1.05 ? R() * Math.PI : 0, 0, TAU); g.fill();
          if (n === 'LETTUCE' || n === 'BROCCOLI') { g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1.5; for (let s = 0; s < 3; s++) { g.beginPath(); g.arc(px, py, rr * (0.3 + s * 0.22), R() * 6, R() * 6 + 2); g.stroke(); } }
        }
      }
      g.restore();
    });
    const t = this.tex(c);
    this.PT = k => [(k % 4) * 0.25, 1 - (Math.floor(k / 4) + 1) * 0.25, (k % 4 + 1) * 0.25, 1 - Math.floor(k / 4) * 0.25];
    return t;
  },
  // a ball for the fruit: twenty faces, smoothed (with the colour and roughness attributes the material wants)
  ballGeo(detail = 0) {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(p.count * 3).fill(1), 3));
    g.setAttribute('aRM', new THREE.Float32BufferAttribute(new Array(p.count * 2).fill(0).map((v, i) => i % 2 ? 0 : 0.42), 2));
    return g;
  },
  produce(M, R, add) {
    const Y = CURB, G = R.inside, Rn = mulberry32(61);
    const st = new PBRBuilder(), sg = new PBRBuilder(), pl = new PBRBuilder(), lt = new PBRBuilder();
    const wood = _c('#9a6a40'), woodD = _c('#6e4a2c'), white = _c('#ffffff'), black = _c('#1c1d20');
    const small = [], big = [];   // [x, y, z, r, stretch, yaw, colour]
    const ptex = this.produceTex();
    this.pileMat = this.glowMat('mkPile', { map: ptex });
    // a bin on a slope: the painted pile over it, a few rows of real ones along its low edge and some loose on top
    const bin = (bx0, bx1, zHigh, zLow, yHigh, yLow, k) => {
      const [n, , cols, r, e] = MK_PRODUCE[k], uv = this.PT(k);
      const a = [bx0, yLow, zLow], b = [bx1, yLow, zLow], c = [bx1, yHigh, zHigh], d = [bx0, yHigh, zHigh];
      if (zLow > zHigh) pl.quad(a, b, c, d, white, [0.6, 0], [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]);
      else pl.quad(b, a, d, c, white, [0.6, 0], [uv[2], uv[1]], [uv[0], uv[1]], [uv[0], uv[3]], [uv[2], uv[3]]);
      const list = r > 0.06 ? big : small, sp = r * 2 * 0.95, L = Math.hypot(zLow - zHigh, yLow - yHigh), rows = Math.min(3, Math.floor(L / sp));
      for (let q = 0; q < rows; q++) {
        const t = 1 - (q + 0.5) * sp / L, z = lerp(zHigh, zLow, t), y = lerp(yHigh, yLow, t) + r * 0.75;
        for (let x = bx0 + r + (q % 2) * r * 0.5; x < bx1 - r * 0.8; x += sp) list.push([x + (Rn() - 0.5) * r * 0.3, y + Rn() * r * 0.2, z + (Rn() - 0.5) * r * 0.3, r * (0.88 + Rn() * 0.22), e, Rn() * TAU, cols[Math.floor(Rn() * cols.length)]]);
      }
      for (let q = 0; q < 7; q++) { const t = Rn() * 0.75, z = lerp(zHigh, zLow, t), y = lerp(yHigh, yLow, t) + r * 0.6; list.push([lerp(bx0 + r, bx1 - r, Rn()), y, z, r * (0.9 + Rn() * 0.2), e, Rn() * TAU, cols[Math.floor(Rn() * cols.length)]]); }
      return n;
    };
    // the tables: a dark wood base, the bins sloping down both long sides from a ridge, the boards between them, a
    // chalkboard on a stick at each bin
    let kind = 0;
    for (const T of M.produce) {
      const cz = (T.z0 + T.z1) / 2;
      st.box(T.x0 + 0.1, T.x1 - 0.1, Y, Y + 0.56, T.z0 + 0.25, T.z1 - 0.25, woodD, RM.wood);
      for (const [ze, zs] of [[T.z0, -1], [T.z1, 1]]) {
        st.box(T.x0, T.x1, Y + 0.5, Y + 0.66, Math.min(ze, ze - zs * 0.05), Math.max(ze, ze - zs * 0.05), wood, RM.wood);
        // (the slope's underside, closed in)
        st.quadOut([T.x0, Y + 0.5, ze], [T.x1, Y + 0.5, ze], [T.x1, Y + 0.92, cz], [T.x0, Y + 0.92, cz], woodD, RM.wood, [0, -1, 0]);
        for (let b = 0; b < 3; b++) {
          const bx0 = T.x0 + 0.05 + b * 1.17, bx1 = bx0 + 1.13, k = kind++ % 15;
          bin(bx0, bx1, cz, ze - zs * 0.06, Y + 0.92, Y + 0.64, k);
          if (b) st.box(bx0 - 0.05, bx0 - 0.03, Y + 0.62, Y + 0.84, Math.min(cz, ze), Math.max(cz, ze), wood, RM.wood);
          const sx = (bx0 + bx1) / 2, sz = ze + zs * 0.04;
          st.box(sx - 0.012, sx + 0.012, Y + 0.5, Y + 0.84, sz - 0.012, sz + 0.012, woodD, RM.wood);
          this.face(sg, [0, 0, zs], [sx - zs * 0.17, Y + 0.84, sz + zs * 0.014], 0.34, 0.17, white, [0.6, 0], this.SG.produce[k]);
        }
      }
      st.box(T.x0, T.x0 + 0.05, Y + 0.5, Y + 0.98, T.z0, T.z1, wood, RM.wood); st.box(T.x1 - 0.05, T.x1, Y + 0.5, Y + 0.98, T.z0, T.z1, wood, RM.wood);
      st.box(T.x0, T.x1, Y + 0.92, Y + 0.98, cz - 0.04, cz + 0.04, wood, RM.wood);
    }
    // the wall case: three sloped decks under a lit canopy, greens and the rest, a mirror at the back
    { const W = M.prodWall, len = W.z1 - W.z0, kinds = [9, 10, 5, 4, 6, 3, 14, 11, 12, 13];
      st.box(W.x0, W.x1, Y, Y + 0.6, W.z0, W.z1, black, [0.4, 0.2]); st.box(W.x0 + 0.1, W.x1, Y + 1.95, Y + 2.2, W.z0, W.z1, black, [0.4, 0.2]);
      st.box(W.x0, W.x1, Y, Y + 2.2, W.z0 - 0.06, W.z0, black, [0.4, 0.2]); st.box(W.x0, W.x1, Y, Y + 2.2, W.z1, W.z1 + 0.06, black, [0.4, 0.2]);
      st.quadOut([W.x1 - 0.02, Y + 0.6, W.z0], [W.x1 - 0.02, Y + 0.6, W.z1], [W.x1 - 0.02, Y + 1.95, W.z1], [W.x1 - 0.02, Y + 1.95, W.z0], _c('#8a9aa4'), [0.05, 0.9], [-1, 0, 0]);
      lt.box(W.x0 + 0.12, W.x0 + 0.2, Y + 1.94, Y + 1.95, W.z0 + 0.1, W.z1 - 0.1, _c('#f2fbff'), [0, 0]);
      const segs = 5, sl = len / segs;
      [[Y + 0.6, Y + 0.85, W.x0, W.x0 + 0.5], [Y + 1.0, Y + 1.22, W.x0 + 0.45, W.x0 + 0.85], [Y + 1.38, Y + 1.56, W.x0 + 0.8, W.x1 - 0.05]].forEach(([yl, yh, xl, xh], lv) => {
        for (let s2 = 0; s2 < segs; s2++) {
          const za = W.z0 + s2 * sl + 0.03, zb = za + sl - 0.06, k = kinds[(s2 * 3 + lv) % kinds.length], [, , cols, r, e] = MK_PRODUCE[k], uv = this.PT(k);
          pl.quad([xl, yl, zb], [xl, yl, za], [xh, yh, za], [xh, yh, zb], white, [0.6, 0], [uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]);
          const list = r > 0.06 ? big : small, sp = r * 1.9;
          for (let q = 0; q < 2; q++) for (let z = za + r; z < zb - r; z += sp) { const t = (q + 0.5) * sp / (xh - xl); list.push([lerp(xl, xh, t), lerp(yl, yh, t) + r * 0.75, z + (Rn() - 0.5) * r * 0.3, r * (0.9 + Rn() * 0.2), e, Rn() * TAU, cols[Math.floor(Rn() * cols.length)]]); }
          if (lv === 0) this.face(sg, [-1, 0, 0], [xl - 0.02, yl - 0.2, za + sl / 2 + 0.17], 0.34, 0.17, white, [0.6, 0], this.SG.produce[k]);
        }
        st.box(xl - 0.03, xl, yl - 0.25, yl + 0.06, W.z0, W.z1, black, [0.4, 0.2]);
      }); }
    // the bananas: a stepped stand, bunches on each step
    const bunches = [];
    { const Bn = M.bananas;
      for (let t = 0; t < 3; t++) {
        const y = Y + 0.45 + t * 0.32, d = 0.6 - t * 0.18;
        st.box(Bn.x - 0.9, Bn.x + 0.9, Y, y, Bn.z - d, Bn.z + d, t ? wood : woodD, RM.wood);
        for (let k = 0; k < 6; k++) for (const sd of t === 2 ? [0] : [-1, 1]) bunches.push([Bn.x - 0.75 + k * 0.3, y + 0.05, Bn.z + sd * (d - 0.14), sd < 0 ? Math.PI : 0]);
      }
      this.face(sg, [0, 0, 1], [Bn.x - 0.17, Y + 1.5, Bn.z + 0.05], 0.34, 0.17, white, [0.6, 0], this.SG.produce[15]);
      st.box(Bn.x - 0.012, Bn.x + 0.012, Y + 1.09, Y + 1.5, Bn.z - 0.01, Bn.z + 0.01, woodD, RM.wood); }
    // the melons in their crates
    for (const m of M.melons) {
      st.box(m.x - 0.6, m.x + 0.6, Y, Y + 0.7, m.z - 0.6, m.z + 0.6, _c('#8a6a44'), RM.wood);
      for (let k = 0; k < 4; k++) st.box(m.x - 0.61, m.x + 0.61, Y + 0.08 + k * 0.17, Y + 0.12 + k * 0.17, m.z - 0.61, m.z + 0.61, woodD, RM.wood);
      for (let q = 0; q < 22; q++) { const a = Rn() * TAU, rr = Rn() * 0.42; big.push([m.x + Math.cos(a) * rr, Y + 0.72 + Rn() * 0.12 + (0.45 - rr) * 0.3, m.z + Math.sin(a) * rr, 0.13 + Rn() * 0.02, 1.15, Rn() * TAU, ['#2a5a24', '#335f2a', '#24502a'][Math.floor(Rn() * 3)]]); }
    }
    // the flowers by the doors: buckets on a stepped stand, bunches in them
    { const Fl = M.floral, bloom = ['#e83a5a', '#f2c21a', '#f2f2ea', '#c84aa8', '#f28a2a', '#e86a8a', '#8a4ad8'];
      for (let t = 0; t < 3; t++) {
        const y = Y + 0.2 + t * 0.28, d = 0.55 - t * 0.17;
        st.box(Fl.x - 1.1, Fl.x + 1.1, Y, y, Fl.z - d, Fl.z + d, _c('#2a2c30'), [0.4, 0.2]);
        for (let k = 0; k < 5; k++) {
          const bx = Fl.x - 0.88 + k * 0.44, bz = Fl.z + (t === 2 ? 0 : 0.3 - t * 0.17);
          st.cyl(bx, bz, 0.14, 0.11, y, y + 0.3, _c('#7a8a96'), RM.metal, 10);
          const col = bloom[Math.floor(Rn() * bloom.length)];
          for (let q = 0; q < 9; q++) { const a = Rn() * TAU, rr = Rn() * 0.12; small.push([bx + Math.cos(a) * rr, y + 0.62 + Rn() * 0.14, bz + Math.sin(a) * rr, 0.045, 1, 0, q < 7 ? col : '#3a6a2a']); }
          st.cyl(bx, bz, 0.1, 0.12, y + 0.3, y + 0.6, _c('#3a6a2a'), [0.8, 0], 8, false);
        }
      } }
    add(st, this.inMat, true, G); add(sg, this.signMat, false, G); add(pl, this.pileMat, false, G); add(lt, this.glowB, false, G);
    // the real ones, as instances
    const inst = (list, detail) => {
      if (!list.length) return;
      const m = new THREE.InstancedMesh(this.ballGeo(detail), this.fruitMat, list.length), o = new THREE.Object3D(), col = new THREE.Color();
      list.forEach(([x, y, z, r, e, yaw, cc], i) => { o.position.set(x, y, z); o.rotation.set(0, yaw, e > 1.5 ? 0.15 : 0); o.scale.set(r * e, r * (e > 1.5 ? 0.9 : 0.94), r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(cc)); });
      m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.castShadow = false; m.receiveShadow = true; m.computeBoundingSphere(); G.add(m);
    };
    inst(small, 1); inst(big, 1);
    // the banana bunches: five curved fingers off a stem, one geometry, an instance a bunch
    if (bunches.length) {
      const parts = [];
      for (let f = 0; f < 5; f++) {
        const a = (f - 2) * 0.22, pts = [];
        for (let s2 = 0; s2 <= 4; s2++) { const t = s2 / 4; pts.push(new THREE.Vector3(Math.sin(a) * 0.05 + Math.sin(a) * t * 0.06, 0.03 + Math.sin(t * Math.PI) * 0.035 + t * 0.02, -0.02 + t * 0.19)); }
        const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 6, 0.018, 5, false);
        parts.push(tg);
      }
      const geo = THREE.BufferGeometryUtils ? THREE.BufferGeometryUtils.mergeGeometries(parts) : this.mergeGeos(parts);
      geo.setAttribute('color', new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count * 3).fill(1), 3));
      geo.setAttribute('aRM', new THREE.Float32BufferAttribute(new Array(geo.attributes.position.count * 2).fill(0).map((v, i) => i % 2 ? 0 : 0.5), 2));
      const m = new THREE.InstancedMesh(geo, this.fruitMat, bunches.length), o = new THREE.Object3D(), col = new THREE.Color();
      bunches.forEach(([x, y, z, h], i) => { o.position.set(x, y, z); o.rotation.set(0, h + (Rn() - 0.5) * 0.4, 0); o.scale.setScalar(0.95 + Rn() * 0.15); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(Rn() < 0.2 ? '#c8d23a' : '#f2d23a')); });
      m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); G.add(m);
    }
  },
  // (when the examples' merge isn't there: positions, normals and uvs end to end)
  mergeGeos(list) {
    const P = [], N = [], U = [];
    for (let g of list) { if (g.index) g = g.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); if (g.attributes.uv) U.push(...g.attributes.uv.array); }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    if (U.length) out.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    return out;
  },
  // ---------- the bakery: racks of bread on the back wall over the counter, the glass case of pastries ----------
  bakery(M, R, add) {
    const Y = CURB, G = R.inside, K = M.bakery, C = K.case, Rn = mulberry32(83);
    const st = new PBRBuilder(), pr = new PBRBuilder(), gl = new PBRBuilder(), lt = new PBRBuilder(), sg = new PBRBuilder();
    const steel = _c('#b8bcc0'), wood = _c('#8a5a34'), woodD = _c('#5a3a22'), stone = _c('#e2ddd2'), white = _c('#ffffff');
    // the counter along the wall and the racks over it
    st.box(K.x0 + 0.2, K.x1, Y, Y + 0.9, K.z0, K.z0 + 0.7, steel, RM.metal); st.box(K.x0 + 0.2, K.x1, Y + 0.9, Y + 0.93, K.z0, K.z0 + 0.72, _c('#d8dadc'), RM.metal);
    const F = { ax: K.x0 + 0.35, az: K.z0 + 0.42, tx: 1, tz: 0, nx: 0, nz: 1 }, len = K.x1 - K.x0 - 0.5;
    for (const y of [1.2, 1.56, 1.92]) { this.slab(st, F, 0, len, -0.42, 0, Y + y - 0.04, Y + y, wood, RM.wood); this.goods(pr, F, 'bakery', 0.03, len - 0.03, Y + y, Y + y + 0.33, 0.04, 0.4, Rn); }
    for (const u of [0, len / 2, len]) this.slab(st, F, u - 0.03, u + 0.03, -0.42, 0, Y + 1.1, Y + 2.3, woodD, RM.wood);
    // the case: a wood front, a stone top edge, the glass over two decks of pastries, lit inside
    st.box(C.x0, C.x1, Y, Y + 0.82, C.z0, C.z1, woodD, RM.wood);
    for (let x = C.x0 + 0.3; x < C.x1 - 0.1; x += 0.6) st.box(x - 0.02, x + 0.02, Y + 0.12, Y + 0.76, C.z1, C.z1 + 0.01, wood, RM.wood);
    st.box(C.x0 - 0.02, C.x1 + 0.02, Y + 0.82, Y + 0.86, C.z0, C.z1 + 0.02, stone, [0.3, 0]);
    const CF = { ax: C.x0 + 0.05, az: C.z1 - 0.05, tx: 1, tz: 0, nx: 0, nz: 1 }, cl = C.x1 - C.x0 - 0.1;
    this.goods(pr, CF, 'pastry', 0.02, cl - 0.02, Y + 0.86, Y + 1.0, 0.04, 0.6, Rn);
    this.slab(st, CF, 0, cl, -0.62, -0.28, Y + 1.03, Y + 1.05, _c('#f4f4f0'), [0.2, 0.4]);
    this.goods(pr, CF, 'pastry', 0.02, cl - 0.02, Y + 1.05, Y + 1.2, 0.3, 0.6, Rn);
    gl.quadOut([C.x0, Y + 0.86, C.z1], [C.x1, Y + 0.86, C.z1], [C.x1, Y + 1.25, C.z1 - 0.3], [C.x0, Y + 1.25, C.z1 - 0.3], white, [0.05, 0.9], [0, 0.6, 0.8]);
    gl.quadOut([C.x0, Y + 1.25, C.z1 - 0.3], [C.x1, Y + 1.25, C.z1 - 0.3], [C.x1, Y + 1.25, C.z0 + 0.1], [C.x0, Y + 1.25, C.z0 + 0.1], white, [0.05, 0.9], [0, 1, 0]);
    for (const x of [C.x0, C.x1]) { gl.quadOut([x, Y + 0.86, C.z0 + 0.1], [x, Y + 0.86, C.z1], [x, Y + 1.25, C.z1 - 0.3], [x, Y + 1.25, C.z0 + 0.1], white, [0.05, 0.9], [x === C.x0 ? -1 : 1, 0, 0]); st.box(x - 0.02, x + 0.02, Y + 0.86, Y + 1.27, C.z0 + 0.1, C.z1, steel, RM.metal); }
    st.box(C.x0, C.x1, Y + 1.25, Y + 1.28, C.z1 - 0.32, C.z1 - 0.28, steel, RM.metal);
    lt.box(C.x0 + 0.05, C.x1 - 0.05, Y + 1.235, Y + 1.245, C.z1 - 0.5, C.z1 - 0.44, _c('#fff2dc'), [0, 0]);
    // the line in script on a board hung over the case, and three warm pendants
    const hz = C.z0 - 0.4;
    st.box(K.x0 + 0.6, K.x1 - 0.6, Y + 3.62, Y + 4.06, hz - 0.03, hz + 0.03, woodD, RM.wood);
    this.face(sg, [0, 0, 1], [K.x0 + 0.65, Y + 3.65, hz + 0.032], K.x1 - K.x0 - 1.3, 0.38, white, [0.6, 0], this.SG.bakeLine);
    for (const dx of [-0.95, 0.95]) st.box((K.x0 + K.x1) / 2 + dx * 3 - 0.006, (K.x0 + K.x1) / 2 + dx * 3 + 0.006, Y + 4.06, M.ceil, hz - 0.006, hz + 0.006, _c('#3a3d42'), RM.metal);
    for (const u of [0.2, 0.5, 0.8]) { const px = lerp(C.x0, C.x1, u), pz = (C.z0 + C.z1) / 2; st.cyl(px, pz, 0.24, 0.06, Y + 2.25, Y + 2.5, _c('#c8a050'), RM.metal, 14, false); st.box(px - 0.006, px + 0.006, Y + 2.5, M.ceil, pz - 0.006, pz + 0.006, _c('#3a3d42'), RM.metal); lt.cyl(px, pz, 0.2, 0.2, Y + 2.27, Y + 2.28, _c('#ffe2b0'), [0, 0], 14); }
    add(st, this.inMat, true, G); add(pr, this.prodMat, false, G); add(lt, this.glowB, false, G); add(sg, this.signMat, false, G);
    const gm = add(gl, this.glass, false, G); gm.renderOrder = 2;
  },
  // ---------- the checkouts: the counter and its belt, the scanner, the till, the card reader, the bag carousel,
  // the lane light on its post, the candy rack by the entry; the closed sign on a lane that's shut ----------
  checkouts(M, R, add) {
    const Y = CURB, G = R.inside, Rn = mulberry32(97);
    const st = new PBRBuilder(), pr = new PBRBuilder(), dk = new PBRBuilder(), lt = new PBRBuilder();
    const white = _c('#ece9e2'), green = _c(MK_GREEN), belt = _c('#1c1d20'), steel = _c('#b8bcc0'), black = _c('#0e0f10'), dark = _c('#2a2c30');
    for (const L of M.lanes) {
      const x = L.lx, za = L.z0, zb = L.z1, top = Y + 0.86;
      st.box(x - 0.45, x + 0.45, Y + 0.1, top, za, zb, white, [0.4, 0]);
      st.box(x - 0.45, x + 0.45, Y, Y + 0.1, za, zb, _c('#3a3d42'), [0.6, 0]);
      st.quadOut([x + 0.452, Y + 0.14, za + 0.12], [x + 0.452, Y + 0.14, zb - 0.12], [x + 0.452, top - 0.1, zb - 0.12], [x + 0.452, top - 0.1, za + 0.12], green, [0.5, 0], [1, 0, 0]);
      st.box(x - 0.36, x + 0.36, top, top + 0.03, L.belt.z0, L.belt.z1, belt, [0.85, 0]);
      for (const sx of [-1, 1]) st.box(x + sx * 0.4 - 0.03, x + sx * 0.4 + 0.03, top, top + 0.07, za, L.scan.z - 0.26, steel, RM.metal);
      st.box(x - 0.45, x + 0.45, top, top + 0.02, L.belt.z1, zb, steel, RM.metal);
      // the scanner: a glass plate in the counter, the tower on the far side of it, the red line
      dk.box(L.scan.x - 0.2, L.scan.x + 0.2, top + 0.02, top + 0.026, L.scan.z - 0.18, L.scan.z + 0.18, black, [0.05, 0.5]);
      st.box(L.scan.x + 0.2, L.scan.x + 0.3, top, top + 0.3, L.scan.z - 0.2, L.scan.z + 0.2, dark, [0.4, 0.2]);
      dk.quadOut([L.scan.x + 0.196, top + 0.06, L.scan.z - 0.16], [L.scan.x + 0.196, top + 0.06, L.scan.z + 0.16], [L.scan.x + 0.196, top + 0.27, L.scan.z + 0.16], [L.scan.x + 0.196, top + 0.27, L.scan.z - 0.16], black, [0.05, 0.5], [-1, 0, 0]);
      lt.box(L.scan.x - 0.17, L.scan.x + 0.17, top + 0.027, top + 0.029, L.scan.z - 0.004, L.scan.z + 0.004, _c('#ff3030'), [0, 0]);
      // the till on its post, turned to the cashier; its screen; the drawer under the edge
      const T = L.till;
      st.box(T.x - 0.03, T.x + 0.03, top, top + 0.34, T.z - 0.03, T.z + 0.03, dark, RM.metal);
      st.box(T.x - 0.06, T.x + 0.01, top + 0.3, top + 0.56, T.z - 0.2, T.z + 0.2, _c('#1a1b1d'), [0.4, 0.2]);
      lt.quadOut([T.x - 0.062, top + 0.32, T.z - 0.18], [T.x - 0.062, top + 0.32, T.z + 0.18], [T.x - 0.062, top + 0.54, T.z + 0.18], [T.x - 0.062, top + 0.54, T.z - 0.18], _c('#a8cce8'), [0, 0], [-1, 0, 0]);
      st.box(x - 0.47, x - 0.2, top - 0.2, top - 0.06, T.z - 0.25, T.z + 0.25, _c('#2a2c30'), [0.4, 0.3]);
      // the card reader on its stand by the customer's edge
      const Cr = L.reader;
      st.box(Cr.x - 0.02, Cr.x + 0.02, top, top + 0.12, Cr.z - 0.02, Cr.z + 0.02, dark, RM.metal);
      st.box(Cr.x - 0.06, Cr.x + 0.06, top + 0.12, top + 0.15, Cr.z - 0.09, Cr.z + 0.09, _c('#1a1b1d'), [0.4, 0.2]);
      lt.box(Cr.x - 0.045, Cr.x + 0.045, top + 0.151, top + 0.153, Cr.z - 0.075, Cr.z + 0.0, _c('#9ae8b0'), [0, 0]);
      // the bag carousel at the far end: a turntable, three racks with a bag open on each
      const Bg = L.bag;
      st.cyl(Bg.x, Bg.z, 0.36, 0.36, top + 0.02, top + 0.04, steel, RM.metal, 18);
      for (let k = 0; k < 3; k++) {
        const a = k / 3 * TAU + 0.5, bx = Bg.x + Math.cos(a) * 0.2, bz = Bg.z + Math.sin(a) * 0.2;
        st.box(bx - 0.01, bx + 0.01, top + 0.04, top + 0.42, bz - 0.01, bz + 0.01, steel, RM.metal);
        st.obox(bx + Math.cos(a) * 0.06, bz + Math.sin(a) * 0.06, 0.24, 0.16, top + 0.05, top + 0.38, -a, _c('#f2f2ee'), [0.7, 0]);
      }
      // the lane light's post (the light on it is a mesh of its own: lit when the lane's open)
      const px = x + 0.38, pz = za + 0.09;
      st.box(px - 0.025, px + 0.025, top, Y + 2.12, pz - 0.025, pz + 0.025, dark, RM.metal);
      // the candy rack by the entry, on the cashier's side
      const ix = x - 0.68;
      st.box(ix - 0.02, ix + 0.02, Y + 0.1, Y + 1.12, za, za + 1.3, _c('#d8d6d0'), [0.5, 0]); st.box(ix - 0.18, ix + 0.18, Y, Y + 0.1, za, za + 1.3, dark, [0.5, 0]);
      st.box(ix - 0.18, ix + 0.18, Y + 1.1, Y + 1.14, za, za + 1.3, green, [0.5, 0]);
      for (const sd of [1, -1]) {
        const IF = sd > 0 ? { ax: ix + 0.18, az: za + 1.3, tx: 0, tz: -1, nx: 1, nz: 0 } : { ax: ix - 0.18, az: za, tx: 0, tz: 1, nx: -1, nz: 0 };
        for (const [y, y1, cat] of [[0.1, 0.45, 'drinks'], [0.5, 0.74, 'baking'], [0.78, 1.08, 'cold']]) { this.slab(st, IF, 0, 1.3, -0.16, 0, Y + y - 0.02, Y + y, _c('#e9e9e5')); this.goods(pr, IF, cat, 0.03, 1.27, Y + y, Y + y1, 0.02, 0.15, Rn); }
      }
      // the cashier's mat
      st.box(L.cashier.x - 0.45, L.cashier.x + 0.45, Y, Y + 0.012, L.cashier.z - 0.65, L.cashier.z + 0.65, _c('#1e1f22'), [0.95, 0]);
      // the lane light, and the closed sign that sits on the belt of a lane that's shut
      const lb = new PBRBuilder(), wc = _c('#ffffff'), uv = this.SG.lane[L.i];
      for (const [n, O] of [[[0, 0, 1], [px - 0.14, Y + 2.12, pz + 0.14]], [[0, 0, -1], [px + 0.14, Y + 2.12, pz - 0.14]], [[1, 0, 0], [px + 0.14, Y + 2.12, pz + 0.14]], [[-1, 0, 0], [px - 0.14, Y + 2.12, pz - 0.14]]]) this.face(lb, n, O, 0.28, 0.28, wc, [0.5, 0], uv);
      const lm = new THREE.MeshBasicMaterial({ map: this.signTex, color: 0x404040 }), lMesh = new THREE.Mesh(lb.build(), lm); G.add(lMesh);
      const cb = new PBRBuilder(), cz = L.belt.z0 + 0.5;
      cb.box(x - 0.02, x + 0.02, top + 0.03, top + 0.12, cz - 0.1, cz + 0.1, dark, RM.metal);
      this.face(cb, [1, 0, 0], [x + 0.025, top + 0.12, cz + 0.18], 0.36, 0.18, wc, [0.5, 0], this.SG.closed); this.face(cb, [-1, 0, 0], [x - 0.025, top + 0.12, cz - 0.18], 0.36, 0.18, wc, [0.5, 0], this.SG.closed);
      const cMesh = new THREE.Mesh(cb.build(), this.signMat); G.add(cMesh);
      R.lanes.push({ L, light: lm, closed: cMesh, open: null });
    }
    add(st, this.inMat, true, G); add(pr, this.prodMat, false, G); add(lt, this.glowB, false, G);
    const dm = new THREE.MeshStandardMaterial({ color: 0x0e0f10, roughness: 0.06, metalness: 0.4 }); add(dk, dm, false, G);
  },
  // lanes open or shut (from 10zh_market.js): the number lit, the sign off the belt
  setLane(M, i, open) {
    const R = this.list.find(r => r.M === M), Ln = R && R.lanes[i];
    if (!Ln || Ln.open === open) return;
    Ln.open = open; Ln.light.color.setHex(open ? 0xffffff : 0x3a3a3a); Ln.closed.visible = !open;
  },
  // ---------- the carts ----------
  // one cart, from its middle: a tapered wire basket on a chassis, a red handle at the back, four casters
  cartModel() {
    if (this.cartG) return this.cartG;
    const fr = new PBRBuilder(), wr = new PBRBuilder(), chrome = _c('#d4d8dc'), red = _c('#c42a2a'), dark = _c('#1a1b1d'), white = _c('#ffffff');
    const bt = [0.27, 0.98, -0.42], ft = [0.235, 0.93, 0.42], bb = [0.24, 0.52, -0.34], fb = [0.205, 0.56, 0.37];
    const P = (c, sx) => [c[0] * sx, c[1], c[2]];
    const q = (a, b, c, d) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]); wr.quad(a, b, c, d, white, RM.metal, [0, 0], [w / 0.24, 0], [w / 0.24, h / 0.24], [0, h / 0.24]); };
    q(P(bb, -1), P(fb, -1), P(ft, -1), P(bt, -1)); q(P(fb, 1), P(bb, 1), P(bt, 1), P(ft, 1));
    q(P(fb, -1), P(fb, 1), P(ft, 1), P(ft, -1)); q(P(bb, 1), P(fb, 1), P(fb, -1), P(bb, -1)); q(P(bb, 1), P(bb, -1), P(bt, -1), P(bt, 1));
    q([0.19, 0.16, -0.36], [-0.19, 0.16, -0.36], [-0.17, 0.16, 0.36], [0.17, 0.16, 0.36]);
    const t = (a, b, r = 0.009, col = chrome) => this.tube(fr, a, b, r, col, RM.metal);
    t(P(bt, -1), P(bt, 1)); t(P(ft, -1), P(ft, 1)); t(P(bt, -1), P(ft, -1)); t(P(bt, 1), P(ft, 1));
    t(P(bt, -1), P(bb, -1)); t(P(bt, 1), P(bb, 1)); t(P(ft, -1), P(fb, -1)); t(P(ft, 1), P(fb, 1)); t(P(bb, -1), P(fb, -1)); t(P(bb, 1), P(fb, 1));
    for (const sx of [-1, 1]) {
      t([sx * 0.22, 0.13, -0.42], [sx * 0.18, 0.13, 0.42], 0.012); t([sx * 0.22, 0.13, -0.42], [sx * 0.262, 0.98, -0.47], 0.013);
      t([sx * 0.18, 0.13, 0.36], [sx * 0.205, 0.56, 0.37], 0.011); t([sx * 0.262, 0.98, -0.47], [sx * 0.275, 1.02, -0.55], 0.012);
      t([sx * 0.2, 0.16, -0.36], [sx * 0.24, 0.52, -0.34], 0.008);
    }
    fr.box(-0.295, 0.295, 1.0, 1.046, -0.578, -0.532, red, [0.4, 0]);
    fr.box(-0.12, 0.12, 0.93, 1.0, -0.6, -0.585, _c(MK_GREEN), [0.5, 0]);
    // (the child seat folded up against the back gate)
    fr.box(-0.19, 0.19, 0.66, 0.93, -0.405, -0.385, red, [0.45, 0]);
    for (const [wx, wz] of [[-0.21, -0.38], [0.21, -0.38], [-0.17, 0.38], [0.17, 0.38]]) { fr.box(wx - 0.018, wx + 0.018, 0.0, 0.11, wz - 0.055, wz + 0.055, dark, [0.7, 0]); fr.box(wx - 0.026, wx + 0.026, 0.1, 0.14, wz - 0.03, wz + 0.03, chrome, RM.metal); }
    this.cartG = { frame: fr.build(), wire: wr.build() };
    return this.cartG;
  },
  // a cart of its own (yours, a shopper's): the two meshes and a group for what's in it
  makeCart() {
    const C = this.cartModel(), g = new THREE.Group(), a = new THREE.Mesh(C.frame, this.cartFrame), b = new THREE.Mesh(C.wire, this.cartWire);
    a.castShadow = b.castShadow = true; g.add(a, b);
    g.load = new THREE.Group(); g.add(g.load);
    scene.add(g);
    return g;
  },
  // the lines of them nested together: inside by the doors, out in the corral (instances, so taking one is just
  // showing one fewer)
  carts(M, R) {
    const C = this.cartModel(), o = new THREE.Object3D();
    // (room for more than start there: the ones brought back go on the end)
    const row = (list, parent, n) => {
      const mf = new THREE.InstancedMesh(C.frame, this.cartFrame, list.length), mw = new THREE.InstancedMesh(C.wire, this.cartWire, list.length);
      list.forEach((c, i) => { o.position.set(c.x, CURB, c.z); o.rotation.set(0, c.h, 0); o.updateMatrix(); mf.setMatrixAt(i, o.matrix); mw.setMatrixAt(i, o.matrix); });
      mf.castShadow = mw.castShadow = parent === scene; mf.computeBoundingSphere(); mw.computeBoundingSphere();
      mf.count = mw.count = n;
      parent.add(mf, mw);
      return { list, mf, mw, n };
    };
    // (inside, the first in the list is the one at the far end: the line grows toward the doors)
    const inside = [];
    for (let k = 0; k < 10; k++) inside.push({ x: M.carts[0].x + (M.carts.length - 1 - k) * 0.36, z: M.carts[0].z, h: M.carts[0].h });
    R.rowIn = row(inside, R.inside, M.carts.length);
    const out = [];
    for (let k = 0; k < 14; k++) out.push({ x: M.corral.x + 2.3 - k * 0.34, z: M.corral.z, h: Math.PI / 2 });
    R.rowOut = row(out, scene, 8);
  },
  // how many are left in a row (taking one from the near end, putting one back on it)
  rowCount(M, which, n) {
    const R = this.list.find(r => r.M === M), Rw = R && (which === 'in' ? R.rowIn : R.rowOut);
    if (!Rw) return 0;
    if (n !== undefined) { Rw.n = clamp(n, 0, Rw.list.length); Rw.mf.count = Rw.mw.count = Rw.n; }
    return Rw.n;
  },
  // ---------- one product, a bag of shopping, a hand basket ----------
  // a product as a box its own size with its own face on the front and the back (produce: a little pile of it)
  itemGeo(id) {
    this.igeo = this.igeo || {};
    if (this.igeo[id]) return this.igeo[id];
    const G = GROC[id], A = this.atlas, wu = A.white, WH = _c('#ffffff'), B = new PBRBuilder();
    let f = null;
    for (const cat in A.rows) { f = A.rows[cat].find(e => e.name === G.art) || null; if (f) break; }
    const pr = MK_PRODUCE.find(p => p[0] === G.art);
    if (f) {
      const flat = ['box', 'pack', 'case', 'six', 'egg', 'tray', 'bacon', 'block', 'loaf', 'baguette', 'bag', 'sack', 'donut', 'croissant', 'muffin', 'cookie', 'cake'].includes(f.kind);
      const w = f.ow, h = f.oneH / MK_PXM, d = flat ? Math.min(0.24, Math.max(0.05, w * 0.4)) : w * 0.92;
      const u0 = f.one[0] / MK_AT, u1 = f.one[1] / MK_AT, v0 = 1 - f.yb / MK_AT, v1 = 1 - (f.yb - f.oneH) / MK_AT;
      const x0 = -w / 2, x1 = w / 2, z0 = -d / 2, z1 = d / 2;
      B.quad([x0, 0, z1], [x1, 0, z1], [x1, h, z1], [x0, h, z1], WH, [0.45, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
      B.quad([x1, 0, z0], [x0, 0, z0], [x0, h, z0], [x1, h, z0], WH, [0.45, 0], [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
      B.quad([x1, 0, z1], [x1, 0, z0], [x1, h, z0], [x1, h, z1], f.side, [0.5, 0], wu, wu, wu, wu);
      B.quad([x0, 0, z0], [x0, 0, z1], [x0, h, z1], [x0, h, z0], f.side, [0.5, 0], wu, wu, wu, wu);
      B.quad([x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], f.top, [0.5, 0], wu, wu, wu, wu);
      B.quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], f.side, [0.5, 0], wu, wu, wu, wu);
    } else {
      // produce: a few of them in a clear bag (a bunch of bananas, a head of lettuce)
      const cols = pr ? pr[2] : ['#c8a050'], r = pr ? Math.min(pr[3], 0.06) : 0.04, n = r > 0.05 ? 1 : 5;
      for (let k = 0; k < n; k++) { const a = k / n * TAU, rr = n > 1 ? r * 1.1 : 0; this.ballInto(B, Math.cos(a) * rr, r + (k === n - 1 && n > 1 ? r * 1.2 : 0), Math.sin(a) * rr, r * (G.art === 'BANANAS' ? 0.7 : 1), _c(cols[k % cols.length]), wu, G.art === 'BANANAS' ? 2.6 : pr ? Math.min(pr[4], 1.4) : 1); }
    }
    return (this.igeo[id] = B.build());
  },
  // a low ball into a builder (eight round, five up), stretched along x by e
  ballInto(B, cx, cy, cz, r, col, wu, e = 1) {
    const S = 8, T = 5, P = (i, j) => { const th = j / T * Math.PI, ph = i / S * TAU; return [cx + Math.sin(th) * Math.cos(ph) * r * e, cy + Math.cos(th) * r, cz + Math.sin(th) * Math.sin(ph) * r]; };
    for (let j = 0; j < T; j++) for (let i = 0; i < S; i++) B.quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), col, [0.5, 0], wu, wu, wu, wu);
  },
  itemMesh(id) { const m = new THREE.Mesh(this.itemGeo(id), this.prodMat); m.castShadow = true; return m; },
  // a carrier bag: white plastic, a green print, the handles up
  bagGeo() {
    if (this.bagG) return this.bagG;
    const B = new PBRBuilder(), wu = this.atlas.white, W = _c('#f2f2ee'), Gr = _c(MK_GREEN), w = 0.28, d = 0.16, h = 0.34;
    const q = (a, b, c, e2, col) => B.quad(a, b, c, e2, col, [0.75, 0], wu, wu, wu, wu);
    q([-w / 2, 0, d / 2], [w / 2, 0, d / 2], [w / 2 * 0.95, h, d / 2 * 0.9], [-w / 2 * 0.95, h, d / 2 * 0.9], W); q([w / 2, 0, -d / 2], [-w / 2, 0, -d / 2], [-w / 2 * 0.95, h, -d / 2 * 0.9], [w / 2 * 0.95, h, -d / 2 * 0.9], W);
    q([w / 2, 0, d / 2], [w / 2, 0, -d / 2], [w / 2 * 0.95, h, -d / 2 * 0.9], [w / 2 * 0.95, h, d / 2 * 0.9], W); q([-w / 2, 0, -d / 2], [-w / 2, 0, d / 2], [-w / 2 * 0.95, h, d / 2 * 0.9], [-w / 2 * 0.95, h, -d / 2 * 0.9], W);
    q([-w * 0.3, 0, d / 2 + 0.001], [w * 0.3, 0, d / 2 + 0.001], [w * 0.3, h * 0.6, d / 2 * 0.95 + 0.001], [-w * 0.3, h * 0.6, d / 2 * 0.95 + 0.001], Gr);
    q([w * 0.3, 0, -d / 2 - 0.001], [-w * 0.3, 0, -d / 2 - 0.001], [-w * 0.3, h * 0.6, -d / 2 * 0.95 - 0.001], [w * 0.3, h * 0.6, -d / 2 * 0.95 - 0.001], Gr);
    // (the tops of what's in it showing, and the two handles)
    q([-w * 0.42, h * 0.92, d * 0.35], [w * 0.42, h * 0.92, d * 0.35], [w * 0.42, h * 0.92, -d * 0.35], [-w * 0.42, h * 0.92, -d * 0.35], _c('#c8a060'));
    for (const sx of [-1, 1]) { this.tube(B, [sx * w * 0.32, h, d * 0.3], [sx * w * 0.2, h + 0.1, d * 0.1], 0.008, W, [0.75, 0]); this.tube(B, [sx * w * 0.2, h + 0.1, d * 0.1], [sx * w * 0.2, h + 0.1, -d * 0.1], 0.008, W, [0.75, 0]); this.tube(B, [sx * w * 0.2, h + 0.1, -d * 0.1], [sx * w * 0.32, h, -d * 0.3], 0.008, W, [0.75, 0]); }
    return (this.bagG = B.build());
  },
  bagMesh() { const m = new THREE.Mesh(this.bagGeo(), this.prodMat); m.castShadow = true; return m; },
  // a hand basket: red plastic, two black handles
  makeBasket() {
    if (!this.basketG) {
      const B = new PBRBuilder(), red = _c('#c42a2a'), blk = _c('#1a1b1d'), w = 0.4, d = 0.28, h = 0.22;
      B.box(-w / 2, w / 2, 0, 0.012, -d / 2, d / 2, red, [0.45, 0]);
      B.box(-w / 2, w / 2, 0, h, -d / 2, -d / 2 + 0.012, red, [0.45, 0]); B.box(-w / 2, w / 2, 0, h, d / 2 - 0.012, d / 2, red, [0.45, 0]);
      B.box(-w / 2, -w / 2 + 0.012, 0, h, -d / 2, d / 2, red, [0.45, 0]); B.box(w / 2 - 0.012, w / 2, 0, h, -d / 2, d / 2, red, [0.45, 0]);
      for (const sz of [-1, 1]) { this.tube(B, [-0.12, h, sz * d * 0.35], [-0.08, h + 0.14, sz * d * 0.12], 0.012, blk, [0.5, 0]); this.tube(B, [-0.08, h + 0.14, sz * d * 0.12], [0.08, h + 0.14, sz * d * 0.12], 0.012, blk, [0.5, 0]); this.tube(B, [0.08, h + 0.14, sz * d * 0.12], [0.12, h, sz * d * 0.35], 0.012, blk, [0.5, 0]); }
      this.basketG = B.build();
    }
    const g = new THREE.Group(), m = new THREE.Mesh(this.basketG, this.cartFrame); m.castShadow = true; g.add(m); g.load = new THREE.Group(); g.add(g.load); scene.add(g);
    return g;
  },
  dropBasket(b) { if (b && b.g) { scene.remove(b.g); b.g = null; } },
  // what's in a cart (or a basket) shown in it: the things themselves packed in rows and layers, or the bags once
  // it's paid for
  fill(L) {
    const g = L.g && L.g.load; if (!g) return;
    for (const c of [...g.children]) g.remove(c);
    const basket = !!L.basket;
    if (L.bags > 0) {
      for (let k = 0; k < Math.min(L.bags, basket ? 2 : 8); k++) { const m = this.bagMesh(); const col = k % 2, row = Math.floor(k / 2) % 3, lay = Math.floor(k / 6); m.position.set((col - 0.5) * 0.2, (basket ? 0.02 : 0.56) + lay * 0.2, basket ? 0 : -0.24 + row * 0.24); m.rotation.y = Math.PI / 2 + (k % 3 - 1) * 0.2; g.add(m); }
      return;
    }
    const list = []; for (const [id, k] of L.items) for (let i = 0; i < k; i++) list.push(id);
    const cols = basket ? 2 : 3, rows = basket ? 2 : 4, per = cols * rows, cap = basket ? 6 : 40;
    list.slice(0, cap).forEach((id, i) => {
      const m = this.itemMesh(id), lay = Math.floor(i / per), j = i % per, cx = j % cols, rz = Math.floor(j / cols);
      if (basket) m.position.set((cx - 0.5) * 0.16, 0.02 + lay * 0.08, (rz - 0.5) * 0.11);
      else m.position.set((cx - 1) * 0.13, 0.58 + lay * 0.11 - (rz === 0 ? 0.03 : 0), -0.24 + rz * 0.17);
      m.rotation.y = (i * 2.399) % TAU; if (lay) m.rotation.z = (i % 2 ? 0.25 : -0.2);
      const s = basket ? 0.8 : 0.85; m.scale.setScalar(s); g.add(m);
    });
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.list.length) return;
    KitchenGfx.update(dt);
    const n = Time.night || 0, cp = camera.position;
    for (const m of this.signMats) m.emissiveIntensity = 0.3 + 0.9 * n;
    for (const R of this.list) {
      const M = R.M, open = typeof Market !== 'undefined' ? Market.isOpen(M) : true;
      // the lights inside: bright in business hours (brighter still against the dark), down to the night lights after
      this.uGlow.value = damp(this.uGlow.value, open ? 0.5 + 0.18 * n : 0.1, 2, dt);
      const cx = (M.bldg.x0 + M.bldg.x1) / 2, cz = (M.bldg.z0 + M.bldg.z1) / 2, far = Math.hypot(cp.x - cx, cp.z - cz) > 150;
      R.inside.visible = !far;
      if (R.rowIn) R.rowIn.mf.visible = R.rowIn.mw.visible = !far;
      // the doors: open for anyone near them in business hours (Market says who), sliding apart into the glass
      for (const D of R.doors) {
        const want = typeof Market !== 'undefined' ? Market.doorWant(M, D.D) : 0;
        D.open = clamp(D.open + (want ? 2.6 : -1.6) * dt, 0, 1);
        const k = smooth01(D.open);
        for (const L of D.leaves) L.g.position.x = L.cx + L.side * k * (MK.door / 2 - 0.06);
        D.D.open = D.open;
      }
    }
  },
};
// ============================================================
// The kitchen at home, the part groceries need: a stainless French-door fridge (the doors swing open, the light
// comes on, and what's in it is on its shelves: the milk, the eggs, the meat on the bottom shelf, the drinks up
// top, the vegetables in the drawers), a glass cooktop with the oven under it and a hood over it, a microwave, and
// a pan for the cooking.
// ============================================================
const KITCHEN = { fridge: { x0: 286.25, x1: 287.95, z0: -193.55, z1: -192.18 }, stand: { x: 287.1, z: -191.72 }, stove: { x: 276.45, z: -191.8, pan: [276.3, -192.48] }, oven: { x: 276.45, z: -191.7 }, micro: { x: 282.9, z: -191.8, box: [282.62, 283.18, -192.95, -192.5] }, board: { x: 284.6, z: -191.8 } };
const KitchenGfx = {
  init() {
    if (typeof EST === 'undefined') return;
    const F = KITCHEN.fridge, FY = EST.floorY, steel = _c('#c4c8cc'), dark = _c('#1a1b1d'), white = _c('#f4f6f8');
    this.mat = pbrMaterial({ key: 'kitch', mat: { envMapIntensity: 0.7 } });
    this.lit = MarketGfx.glowMat('kitchIn', {}, this.uIn = { value: 0.15 });
    const B = new PBRBuilder(), In = new PBRBuilder();
    const y0 = FY + 0.64, y1 = FY + 2.06;
    // the body: the sides, the top, the freezer drawer at the bottom with its handle; the back of the inside
    B.box(F.x0, F.x0 + 0.04, FY, FY + 2.1, F.z0, F.z1, steel, RM.metal); B.box(F.x1 - 0.04, F.x1, FY, FY + 2.1, F.z0, F.z1, steel, RM.metal);
    B.box(F.x0, F.x1, FY + 2.06, FY + 2.1, F.z0, F.z1, steel, RM.metal); B.box(F.x0, F.x1, FY, FY + 0.62, F.z0, F.z1 + 0.06, steel, RM.metal);
    B.box(F.x0 + 0.2, F.x1 - 0.2, FY + 0.52, FY + 0.55, F.z1 + 0.06, F.z1 + 0.1, _c('#a8acb0'), RM.metal);
    // inside: a white liner, lit when the doors are open; two glass shelves, the drawers at the bottom
    In.quadOut([F.x0 + 0.04, y0, F.z0 + 0.04], [F.x1 - 0.04, y0, F.z0 + 0.04], [F.x1 - 0.04, y1, F.z0 + 0.04], [F.x0 + 0.04, y1, F.z0 + 0.04], white, [0.4, 0], [0, 0, 1]);
    In.quadOut([F.x0 + 0.04, y0, F.z0], [F.x0 + 0.04, y0, F.z1], [F.x0 + 0.04, y1, F.z1], [F.x0 + 0.04, y1, F.z0], white, [0.4, 0], [1, 0, 0]);
    In.quadOut([F.x1 - 0.04, y0, F.z0], [F.x1 - 0.04, y0, F.z1], [F.x1 - 0.04, y1, F.z1], [F.x1 - 0.04, y1, F.z0], white, [0.4, 0], [-1, 0, 0]);
    In.quadOut([F.x0, y1 - 0.01, F.z0], [F.x1, y1 - 0.01, F.z0], [F.x1, y1 - 0.01, F.z1], [F.x0, y1 - 0.01, F.z1], white, [0.4, 0], [0, -1, 0]);
    In.quadOut([F.x0, y0, F.z0], [F.x1, y0, F.z0], [F.x1, y0, F.z1], [F.x0, y0, F.z1], white, [0.4, 0], [0, 1, 0]);
    this.shelfY = [y0, FY + 1.0, FY + 1.36, FY + 1.7];
    for (const y of [FY + 1.0, FY + 1.36, FY + 1.7]) In.box(F.x0 + 0.05, F.x1 - 0.05, y - 0.012, y, F.z0 + 0.05, F.z1 - 0.06, _c('#dfe8ec'), [0.05, 0.3]);
    In.box(F.x0 + 0.06, (F.x0 + F.x1) / 2 - 0.01, y0, FY + 0.95, F.z1 - 0.5, F.z1 - 0.06, _c('#e8eef0'), [0.1, 0.2]); In.box((F.x0 + F.x1) / 2 + 0.01, F.x1 - 0.06, y0, FY + 0.95, F.z1 - 0.5, F.z1 - 0.06, _c('#e8eef0'), [0.1, 0.2]);
    const lt = new PBRBuilder(); lt.box(F.x0 + 0.2, F.x1 - 0.2, y1 - 0.03, y1 - 0.02, F.z0 + 0.3, F.z0 + 0.4, _c('#ffffff'), [0, 0]);
    // the cooktop: black glass on the counter, four burners; the oven under it, the hood over it; the microwave
    const S = KITCHEN.stove, cx = S.x, ct = FY + 1.0;
    B.box(cx - 0.45, cx + 0.45, ct, ct + 0.012, -193.05, -192.22, dark, [0.05, 0.4]);
    this.burners = [];
    for (const [bx, bz] of [[cx - 0.18, -192.48], [cx + 0.2, -192.48], [cx - 0.18, -192.85], [cx + 0.2, -192.85]]) { B.cyl(bx, bz, 0.1, 0.1, ct + 0.012, ct + 0.014, _c('#3a3c40'), [0.2, 0.3], 20, false); }
    this.ringMat = new THREE.MeshBasicMaterial({ color: 0xff4a10, transparent: true, opacity: 0 });
    { const g = new THREE.RingGeometry(0.06, 0.095, 24); g.rotateX(-Math.PI / 2); this.ring = new THREE.Mesh(g, this.ringMat); this.ring.position.set(S.pan[0], ct + 0.016, S.pan[1]); scene.add(this.ring); }
    B.box(cx - 0.45, cx + 0.45, FY + 0.12, FY + 0.86, -192.12, -192.08, dark, [0.05, 0.4]);
    B.box(cx - 0.36, cx + 0.36, FY + 0.76, FY + 0.79, -192.08, -192.03, steel, RM.metal);
    for (let k = 0; k < 4; k++) B.cyl(cx - 0.3 + k * 0.2, -192.07, 0.022, 0.022, FY + 0.89, FY + 0.92, steel, RM.metal, 10);
    B.box(cx - 0.5, cx + 0.5, FY + 1.62, FY + 1.9, -193.6, -192.92, steel, RM.metal);
    lt.box(cx - 0.3, cx + 0.3, FY + 1.618, FY + 1.62, -193.4, -193.1, _c('#fff2dc'), [0, 0]);
    const Mi = KITCHEN.micro.box;
    B.box(Mi[0], Mi[1], ct, ct + 0.32, Mi[2], Mi[3], dark, [0.3, 0.2]);
    B.box(Mi[0] + 0.04, Mi[1] - 0.14, ct + 0.05, ct + 0.27, Mi[3], Mi[3] + 0.005, _c('#2a2e32'), [0.05, 0.5]);
    B.box(Mi[1] - 0.11, Mi[1] - 0.03, ct + 0.06, ct + 0.26, Mi[3], Mi[3] + 0.006, _c('#3a3c40'), [0.3, 0.2]);
    this.microLight = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), new THREE.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0 }));
    this.microLight.position.set((Mi[0] + Mi[1]) / 2 - 0.05, ct + 0.16, Mi[3] + 0.008); scene.add(this.microLight);
    // a chopping board by the fridge
    const Bd = KITCHEN.board; B.box(Bd.x - 0.22, Bd.x + 0.22, ct, ct + 0.02, -192.62, -192.32, _c('#b8875a'), RM.wood);
    const add = (b, m) => { const mesh = new THREE.Mesh(b.build(), m); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh); return mesh; };
    add(B, this.mat); add(In, this.lit);
    this.lightMesh = new THREE.Mesh(lt.build(), new THREE.MeshBasicMaterial({ vertexColors: true })); scene.add(this.lightMesh);
    // the doors: a pane each side, hinged at the outer edges, the handles down the middle, the dispenser on the left
    this.doors = [];
    for (const side of [-1, 1]) {
      const w = (F.x1 - F.x0) / 2 - 0.005, g = new THREE.Group(), D = new PBRBuilder();
      const a = side < 0 ? 0 : -w, b = side < 0 ? w : 0;
      D.box(a, b, 0, y1 - y0 + 0.02, 0, 0.07, steel, RM.metal);
      D.box(a + 0.02, b - 0.02, 0.06, y1 - y0 - 0.04, -0.03, 0, _c('#e8ecee'), [0.4, 0]);
      const hx = side < 0 ? w - 0.06 : -w + 0.06;
      D.box(hx - 0.015, hx + 0.015, 0.35, 1.25, 0.11, 0.13, _c('#d8dcdf'), RM.metal);
      D.box(hx - 0.012, hx + 0.012, 0.33, 0.37, 0.07, 0.11, _c('#d8dcdf'), RM.metal); D.box(hx - 0.012, hx + 0.012, 1.23, 1.27, 0.07, 0.11, _c('#d8dcdf'), RM.metal);
      if (side < 0) D.box(0.2, 0.55, 0.62, 0.98, 0.07, 0.072, _c('#2a2c30'), [0.1, 0.3]);
      // (the bins on the inside of the door)
      for (const yy of [0.25, 0.65, 1.05]) D.box(a + 0.05, b - 0.05, yy, yy + 0.1, -0.12, -0.03, _c('#dfe8ec'), [0.1, 0.2]);
      const m = new THREE.Mesh(D.build(), this.mat); m.castShadow = true; g.add(m);
      g.position.set(side < 0 ? F.x0 : F.x1, y0 - 0.01, F.z1 - 0.01); scene.add(g);
      this.doors.push({ g, side });
    }
    this.open = 0; this.want = 0;
    // the pan (it sits on the cooktop; the cooking picks it up)
    const pan = new THREE.Group(), PM = new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.35, metalness: 0.7 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.045, 24, 1, true), PM); body.position.y = 0.022; pan.add(body);
    const base = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), PM); base.rotation.x = -Math.PI / 2; base.position.y = 0.004; pan.add(base);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.2), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.6 })); hd.position.set(0, 0.035, 0.22); pan.add(hd);
    this.food = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 18), new THREE.MeshStandardMaterial({ color: 0x8a4a2a, roughness: 0.7 })); this.food.position.y = 0.02; this.food.visible = false; pan.add(this.food);
    this.pan = pan; this.panHome(); scene.add(pan);
    this.contents = new THREE.Group(); scene.add(this.contents);
    this.fill();
  },
  panHome() { const S = KITCHEN.stove; this.pan.position.set(S.pan[0], EST.floorY + 1.014, S.pan[1]); this.pan.rotation.set(0, Math.PI / 4, 0); },
  // what's in it, on the shelves: the drinks up top, the dairy and the leftovers in the middle, the meat at the
  // bottom, the vegetables and the fruit in the drawers
  fill(stock) {
    if (!this.contents) return;
    stock = stock || (typeof Market !== 'undefined' ? Market.stock() : {});
    for (const c of [...this.contents.children]) this.contents.remove(c);
    const F = KITCHEN.fridge, FY = EST.floorY, shelf = { cold: 3, drinks: 3, dairy: 2, meat: 1, produce: 0, bakery: 2, frozen: -1, breakfast: 2 };
    const rows = [[], [], [], []];
    for (const id in stock) {
      const G = GROC[id]; if (!G || stock[id] <= 0) continue;
      let s2 = shelf[G.dep]; if (s2 === undefined) continue; if (s2 < 0) continue;
      if (G.dep === 'breakfast' && !['jam', 'pbutter'].includes(id)) continue;
      if (G.dep === 'drinks' && !['cola', 'lemonlime', 'icedtea', 'applejuice', 'sparkling'].includes(id)) continue;
      if (G.dep === 'bakery' && !['cake', 'pie'].includes(id)) continue;
      const n = Math.min(3, Math.ceil(stock[id] / Math.max(1, G.serv)));
      for (let k = 0; k < n; k++) rows[s2].push(id);
    }
    rows.forEach((L, r) => {
      const y = this.shelfY[r] + 0.002;
      let x = F.x0 + 0.12;
      for (const id of L) {
        const m = MarketGfx.itemMesh(id); const box = new THREE.Box3().setFromObject(m), w = box.max.x - box.min.x;
        if (x + w > F.x1 - 0.1) break;
        m.position.set(x + w / 2, y, r === 0 ? F.z1 - 0.3 : F.z0 + 0.3 + ((x * 7) % 1) * 0.25); m.rotation.y = r === 0 ? 0 : (x * 13) % 0.4 - 0.2;
        this.contents.add(m); x += w + 0.03;
      }
    });
    this.contents.visible = this.open > 0.05;
  },
  update(dt) {
    if (!this.doors) return;
    this.open = clamp(this.open + (this.want ? 2.2 : -2.6) * dt, 0, 1);
    const k = smooth01(this.open) * 1.75;
    for (const D of this.doors) D.g.rotation.y = D.side < 0 ? -k : k;
    this.uIn.value = 0.15 + this.open * 0.75;
    this.lightMesh.visible = this.contents.visible = this.open > 0.05;
    if (this.open <= 0.001 && this.wasOpen) { this.wasOpen = false; if (Audio.ctx && Audio.ready && Audio.noise && Math.hypot(Player.x - 287, Player.z + 192) < 12) Audio.noise(Audio.ctx.currentTime, 0.08, 0.06, 'lowpass', 300, 0.7); }
    if (this.open > 0.3) this.wasOpen = true;
  },
};
