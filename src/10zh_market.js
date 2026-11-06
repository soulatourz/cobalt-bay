// ============================================================
// Groceries. Harbor Fresh (02p_market.js, drawn in 04r_market.js) is open six in the morning till eleven at night.
// Walk in through the sliding doors, take a cart from the line by the doors (or just shop with a basket on your
// arm), and go round: E at a shelf shows what's on it, and each thing you take goes into the cart from the shelf,
// by hand. At the checkout you put it all on the belt, the cashier scans it through and bags it, you pay at the
// card reader, and the bags go back in the cart. Push it out to your car and E at the trunk loads them in (or walk
// home with them in your hands). At home, take them out of the trunk and put them away in the fridge and the
// cupboards, and from then on the kitchen cooks from what's there: eggs and toast, spaghetti, steak and potatoes,
// a frozen pizza, a bowl of cereal, a sandwich; snacks and drinks too. Shoppers with their own carts go round with
// you, two lanes are open by day (one late), the baker's behind the bakery case, and the carts you leave about end
// up back in the corral.
// ============================================================
// what's for sale, department by department: [id, name, size, price, servings (0: not food), the packaging's name]
// a shopper only glancing round at a noise (or on the phone about it), who'll shop on after
const MKT_LOOK = new Set(['watch', 'film', 'call']);
const GROCERY = {
  breakfast: [['cereal', 'Oat Rings cereal', '12 oz box', 4.29, 6, 'OAT RINGS'], ['oats', 'Old-fashioned oats', '18 oz', 3.99, 8, 'OATS'], ['bread', 'White sandwich bread', 'loaf', 2.99, 10, 'WHITE'],
    ['wheat', 'Whole wheat bread', 'loaf', 3.49, 10, 'WHEAT'], ['coffee', 'Ground coffee', '12 oz bag', 8.99, 15, 'COFFEE'], ['pancake', 'Pancake mix', '32 oz box', 3.29, 8, 'PANCAKE'],
    ['pbutter', 'Peanut butter', '16 oz jar', 3.49, 10, 'PEANUT BUTTER'], ['jam', 'Strawberry jam', '18 oz jar', 3.79, 12, 'JAM'], ['syrup', 'Maple syrup', '12 oz', 6.99, 10, 'SYRUP']],
  pantry: [['spaghetti', 'Spaghetti', '1 lb box', 1.69, 4, 'SPAGHETTI'], ['sauce', 'Marinara sauce', '24 oz jar', 3.49, 4, 'MARINARA'], ['rice', 'Long grain rice', '2 lb bag', 3.29, 10, 'RICE'],
    ['soup', 'Tomato soup', 'can', 1.79, 1, 'TOMATO SOUP'], ['beans', 'Black beans', 'can', 1.29, 2, 'BLACK BEANS'], ['tuna', 'Tuna', '5 oz can', 1.59, 1, 'TUNA'],
    ['mac', 'Mac & cheese', 'box', 1.49, 2, 'MAC & CHEESE'], ['tortillas', 'Flour tortillas', '10 count', 2.99, 5, 'TORTILLAS'], ['ketchup', 'Ketchup', '20 oz', 2.79, 20, 'KETCHUP']],
  snacks: [['chips', 'Kettle chips', '8 oz bag', 4.49, 4, 'KETTLE CRISPS'], ['tortchips', 'Tortilla chips', '13 oz bag', 4.29, 5, 'TORTILLA'], ['cookies', 'Chocolate chip cookies', '13 oz', 3.99, 6, 'CHOC CHIP'],
    ['crackers', 'Butter crackers', '13.7 oz', 3.49, 6, 'CRACKERS'], ['popcorn', 'Microwave popcorn', '3 pack', 3.99, 3, 'POPCORN'], ['nuts', 'Mixed nuts', '15 oz can', 6.99, 8, 'MIXED NUTS'], ['pretzels', 'Pretzels', '16 oz bag', 3.29, 6, 'PRETZELS']],
  drinks: [['cola', 'Bayside Cola', '2 liter', 2.49, 6, 'COLA'], ['lemonlime', 'Lemon-lime soda', '2 liter', 2.49, 6, 'LEMON-LIME'], ['water', 'Spring water', '24 pack', 5.99, 24, 'SPRING WATER'],
    ['applejuice', 'Apple juice', '64 oz', 3.99, 8, 'APPLE JUICE'], ['sport', 'Sports drink', '28 oz', 1.89, 1, 'SPORT'], ['sparkling', 'Sparkling water', '8 pack', 4.99, 8, 'SPARKLING'], ['icedtea', 'Iced tea', '64 oz', 3.49, 8, 'ICED TEA']],
  frozen: [['pizza', 'Frozen pepperoni pizza', '12 inch', 6.49, 2, 'PEPPERONI'], ['icecream', 'Vanilla bean ice cream', '1.5 quart', 4.99, 6, 'VANILLA'], ['choc', 'Chocolate ice cream', '1.5 quart', 4.99, 6, 'CHOCOLATE'],
    ['veg', 'Frozen mixed vegetables', '16 oz', 2.29, 4, 'MIXED VEG'], ['lasagna', 'Frozen lasagna dinner', '10 oz', 3.99, 1, 'LASAGNA'], ['burritos', 'Frozen burritos', '8 pack', 6.99, 8, 'BURRITOS'],
    ['waffles', 'Frozen waffles', '10 count', 3.49, 5, 'WAFFLES'], ['fries', 'Frozen fries', '32 oz', 3.99, 4, 'FRIES']],
  household: [['towels', 'Paper towels', '6 rolls', 8.99, 0, 'PAPER TOWELS'], ['tissue', 'Bath tissue', '12 rolls', 11.99, 0, 'BATH TISSUE'], ['detergent', 'Laundry detergent', '92 oz', 12.99, 0, 'ULTRA CLEAN'],
    ['dishsoap', 'Dish soap', '19 oz', 3.49, 0, 'DISH SOAP'], ['trash', 'Trash bags', '40 count', 8.49, 0, 'TRASH BAGS'], ['sponges', 'Sponges', '6 pack', 3.29, 0, 'SPONGES'], ['foil', 'Aluminum foil', '75 sq ft', 4.99, 0, 'FOIL']],
  baking: [['flour', 'All-purpose flour', '5 lb', 4.29, 0, 'FLOUR'], ['sugar', 'Sugar', '4 lb', 3.99, 0, 'SUGAR'], ['cakemix', 'Cake mix', '15 oz', 2.49, 0, 'CAKE MIX'],
    ['salsa', 'Salsa', '16 oz jar', 3.99, 6, 'SALSA'], ['soy', 'Soy sauce', '15 oz', 3.29, 0, 'SOY SAUCE'], ['ramen', 'Instant ramen', '6 pack', 3.49, 6, 'RAMEN'], ['paprika', 'Paprika', '2.5 oz', 3.99, 0, 'PAPRIKA']],
  dairy: [['milk', 'Milk, 2%', 'gallon', 3.89, 12, '2% MILK'], ['wholemilk', 'Whole milk', 'gallon', 3.99, 12, 'WHOLE MILK'], ['eggs', 'Large eggs', 'dozen', 3.49, 6, 'LARGE EGGS'],
    ['cheese', 'Sharp cheddar', '8 oz', 3.99, 8, 'CHEDDAR'], ['butter', 'Butter', '1 lb', 5.49, 16, 'BUTTER'], ['yogurt', 'Strawberry yogurt', '5.3 oz', 1.29, 1, 'YOGURT'], ['oj', 'Orange juice', '52 oz', 4.49, 6, 'ORANGE JUICE']],
  meat: [['chicken', 'Chicken breasts', '1.5 lb', 8.99, 3, 'CHICKEN BREAST'], ['beef', 'Ground beef 80/20', '1 lb', 6.49, 3, 'GROUND BEEF'], ['steak', 'Ribeye steaks', '2 pack', 18.99, 2, 'RIBEYE'],
    ['salmon', 'Salmon fillets', '2 pack', 12.99, 2, 'SALMON'], ['pork', 'Pork chops', '4 pack', 9.49, 4, 'PORK CHOPS'], ['bacon', 'Bacon', '12 oz', 6.99, 4, 'BACON'], ['turkey', 'Deli turkey', '9 oz', 5.49, 4, 'DELI TURKEY']],
  cold: [['beer', 'Harbor Lager', '6 pack', 9.99, 6, 'HARBOR LAGER'], ['ale', 'Cobalt Pale Ale', '6 pack', 11.49, 6, 'PALE ALE'], ['wine', 'Hillside Cabernet', '750 ml', 13.99, 5, 'CABERNET'],
    ['white', 'Hillside Chardonnay', '750 ml', 12.99, 5, 'CHARDONNAY'], ['energy', 'Energy drink', '16 oz can', 2.99, 1, 'VOLT'], ['coldbrew', 'Cold brew coffee', '11 oz', 3.99, 1, 'COLD BREW']],
  produce: [['bananas', 'Bananas', 'a bunch', 1.49, 5, 'BANANAS'], ['apples', 'Apples', '3 lb bag', 4.99, 6, 'APPLES'], ['oranges', 'Oranges', '4 lb bag', 5.99, 8, 'ORANGES'],
    ['lettuce', 'Romaine lettuce', 'a head', 1.99, 3, 'LETTUCE'], ['tomatoes', 'Tomatoes', '1 lb', 2.49, 3, 'TOMATOES'], ['potatoes', 'Russet potatoes', '5 lb bag', 4.49, 8, 'POTATOES'],
    ['onions', 'Yellow onions', '3 lb bag', 3.49, 6, 'ONIONS'], ['avocados', 'Avocados', '2', 2.50, 2, 'AVOCADOS'], ['broccoli', 'Broccoli', 'a head', 2.29, 3, 'BROCCOLI'], ['grapes', 'Red grapes', '2 lb', 3.99, 4, 'GRAPES']],
  bakery: [['baguette', 'Baguette', 'baked today', 2.49, 3, 'BAGUETTE'], ['sourdough', 'Sourdough loaf', 'baked today', 4.99, 8, 'SOURDOUGH'], ['buns', 'Hamburger buns', '8 pack', 2.99, 4, 'DINNER ROLLS'],
    ['croissants', 'Croissants', '4 pack', 5.49, 4, 'CROISSANT'], ['donuts', 'Donuts', 'half dozen', 6.49, 6, 'DONUT'], ['muffins', 'Blueberry muffins', '4 pack', 5.99, 4, 'MUFFIN'],
    ['cake', 'Birthday cake', '8 inch, frosted', 21.99, 10, 'CAKE'], ['pie', 'Apple pie', '9 inch', 8.99, 8, 'APPLE PIE']],
};
// (groceries are priced to the cent)
const fmtCents = n => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const GROC = {};
for (const dep in GROCERY) for (const [id, name, size, price, serv, art] of GROCERY[dep]) GROC[id] = { id, name, size, price, serv, art, dep };
// the departments: where you shop them (the aisles are the seven in MK_AISLES)
const GROC_DEPS = { breakfast: 'Aisle 1: bread, cereal, breakfast', pantry: 'Aisle 2: pasta, rice, canned', snacks: 'Aisle 3: snacks', drinks: 'Aisle 4: soda, water, juice', frozen: 'Aisle 5: frozen foods', household: 'Aisle 6: paper, cleaning, household', baking: 'Aisle 7: baking, spices, international', dairy: 'The dairy case', meat: 'The butcher\'s case', cold: 'Cold drinks, beer and wine', produce: 'Fresh produce', bakery: 'The bakery' };
// what the kitchen at home can make from what's in: [id, name, needs (each one serving), how (stove, oven, counter,
// microwave), the dish, health, a line]; the first ones it can make come first
const RECIPES = [
  ['steak', 'Steak and potatoes', ['steak', 'potatoes'], 'stove', 'steak', 60, 'Ribeye, a baked potato. The real thing.'],
  ['salmon', 'Salmon and a salad', ['salmon', 'lettuce'], 'stove', 'salmon', 55, 'Salmon and greens. You feel good about it.'],
  ['chicken', 'Chicken and rice', ['chicken', 'rice'], 'stove', 'chicken', 50, 'Chicken and rice. Simple and good.'],
  ['spaghetti', 'Spaghetti marinara', ['spaghetti', 'sauce'], 'stove', 'spaghetti', 45, 'A big plate of spaghetti.'],
  ['burgers', 'Burgers', ['beef', 'buns'], 'stove', 'burger', 50, 'A burger off your own pan.'],
  ['tacos', 'Beef tacos', ['beef', 'tortillas'], 'stove', 'tacos', 45, 'Tacos, the way you like them.'],
  ['pork', 'Pork chops and greens', ['pork', 'broccoli'], 'stove', 'steak', 50, 'Pork chops and broccoli.'],
  ['pancakes', 'Pancakes', ['pancake', 'eggs', 'milk|wholemilk'], 'stove', 'pancakes', 40, 'A stack of pancakes.'],
  ['eggs', 'Eggs and toast', ['eggs', 'bread|wheat|sourdough'], 'stove', 'eggs', 35, 'Two eggs and toast.'],
  ['bacon', 'Bacon and eggs', ['bacon', 'eggs'], 'stove', 'eggs', 40, 'Bacon and eggs. Breakfast done right.'],
  ['pizza', 'Frozen pizza', ['pizza'], 'oven', 'pizza', 45, 'Fifteen minutes in the oven. Worth it.'],
  ['lasagna', 'Frozen lasagna', ['lasagna'], 'microwave', 'lasagna', 35, 'Lasagna out of the microwave.'],
  ['burrito', 'A burrito', ['burritos'], 'microwave', 'burrito', 30, 'A hot burrito.'],
  ['mac', 'Mac and cheese', ['mac'], 'stove', 'mac', 35, 'Mac and cheese. Comfort food.'],
  ['ramen', 'Ramen', ['ramen'], 'stove', 'ramen', 30, 'A bowl of ramen.'],
  ['soup', 'Tomato soup', ['soup'], 'stove', 'soup', 25, 'A bowl of hot soup.'],
  ['sandwich', 'A turkey sandwich', ['turkey', 'bread|wheat|sourdough|baguette'], 'counter', 'sandwich', 35, 'A turkey sandwich.'],
  ['cheese', 'A grilled cheese', ['cheese', 'bread|wheat|sourdough'], 'stove', 'sandwich', 35, 'A grilled cheese, golden.'],
  ['pbj', 'Peanut butter and jelly', ['pbutter', 'jam', 'bread|wheat'], 'counter', 'sandwich', 30, 'PB and J.'],
  ['cereal', 'A bowl of cereal', ['cereal', 'milk|wholemilk'], 'counter', 'cereal', 25, 'Cereal and cold milk.'],
  ['oats', 'Oatmeal', ['oats'], 'stove', 'oatmeal', 25, 'A bowl of oatmeal.'],
  ['waffles', 'Waffles', ['waffles'], 'counter', 'pancakes', 30, 'Waffles out of the toaster.'],
];
// snacks and drinks: eaten or drunk where you are
const SNACKS = [
  ['chips', 'Some chips', 'hand', 10], ['tortchips', 'Chips and salsa', 'hand', 12], ['cookies', 'A couple of cookies', 'hand', 8], ['crackers', 'Some crackers', 'hand', 8], ['pretzels', 'Some pretzels', 'hand', 8], ['nuts', 'A handful of nuts', 'hand', 10],
  ['apples', 'An apple', 'fruit', 12], ['bananas', 'A banana', 'fruit', 12], ['oranges', 'An orange', 'fruit', 12], ['grapes', 'Some grapes', 'fruit', 10],
  ['icecream', 'A bowl of ice cream', 'bowl', 12], ['choc', 'A bowl of chocolate ice cream', 'bowl', 12], ['yogurt', 'A yogurt', 'bowl', 10],
  ['donuts', 'A donut', 'pastry', 12], ['croissants', 'A croissant', 'pastry', 12], ['muffins', 'A muffin', 'pastry', 12], ['cake', 'A slice of cake', 'pastry', 15], ['pie', 'A slice of pie', 'pastry', 14],
  ['popcorn', 'A bag of popcorn', 'hand', 10],
];
const DRINKS = [['cola', 'A glass of cola', 'cola', 4], ['lemonlime', 'A glass of lemon-lime', 'water', 4], ['oj', 'A glass of orange juice', 'juice', 6], ['applejuice', 'A glass of apple juice', 'juice', 5], ['milk', 'A glass of milk', 'milk', 6], ['wholemilk', 'A glass of milk', 'milk', 6],
  ['water', 'A bottle of water', 'water', 3], ['icedtea', 'A glass of iced tea', 'juice', 4], ['sparkling', 'Sparkling water', 'water', 3], ['coffee', 'A cup of coffee', 'coffee', 6], ['beer', 'A cold beer', 'beer', 5], ['ale', 'A pale ale', 'beer', 5],
  ['wine', 'A glass of red', 'wine', 5], ['white', 'A glass of white', 'white', 5], ['energy', 'An energy drink', 'cola', 8], ['coldbrew', 'A cold brew', 'coffee', 6], ['sport', 'A sports drink', 'water', 5]];
const MKT = { cartTop: 1.45, backTop: 0.85, basketMax: 12, cartMax: 60, perBag: 7, shoppers: 6 };
const MK_STAFF = () => fillLook({ shirt: '#3d8b52', pants: '#1e2024', collar: true, neck: 3.08, topKind: 1, jacket: false, shorts: false, skirt: null, dress: false, hat: false, carry: null, phone: false, wealth: 1 });
const MK_LINES = {
  hello: ['Hi there! Find everything okay?', 'Hey, how\'s your day going?', 'Hi! Do you have a Harbor Fresh card?', 'Good afternoon! Paper or plastic? Kidding, it\'s plastic.'],
  total: ['Your total\'s', 'That comes to', 'Okay, that\'ll be'],
  bye: ['Have a good one!', 'Thanks, see you next time!', 'You\'re all set. Have a great day!', 'Receipt\'s in the bag. Take care!'],
  baker: ['Sourdough just came out of the oven.', 'Croissants are still warm.', 'Fresh donuts!', 'Can I get you anything?'],
  pa: ['Attention Harbor Fresh shoppers: fresh sourdough is just out of the oven at our bakery.', 'Good news, shoppers: ribeye steaks are two for eighteen ninety-nine this week at the butcher\'s case.', 'Clean-up in aisle four, please. Clean-up, aisle four.', 'Thank you for shopping Harbor Fresh. Don\'t miss this week\'s specials on the endcaps.', 'Shoppers, our produce team has fresh strawberries and melons out now.'],
  closing: 'Attention shoppers: Harbor Fresh will be closing in fifteen minutes. Please bring your final purchases to the front.',
  shopper: ['Where do they keep the peanut butter?', 'Ugh, they moved everything again.', 'Did we need milk?', 'Two for five, not bad.', 'I forgot the list.'],
};
const Market = {
  cart: null, basket: null, loose: [], staff: [], shoppers: [], spawnT: 2, pushBack: false, grids: new Map(),
  isOpen(M, h = Time.hour) { return h >= MK.open && h < MK.close; },
  // anyone close to a pair of doors (on either side of it) has it open, in business hours
  doorWant(M, D) {
    if (!this.isOpen(M)) return false;
    const near = (x, z) => Math.abs(x - M.doorX) < 2.0 && Math.abs(z - D.z) < (D.mk === 'in' ? 2.4 : 2.8);
    if (!Player.vehicle && near(Player.x, Player.z)) return true;
    for (const p of this.shoppers) if (!p.removed && near(p.x, p.z)) return true;
    return false;
  },
  near(px, pz, r = 150) { for (const M of City.markets) if (Math.hypot(px - (M.bldg.x0 + M.bldg.x1) / 2, pz - (M.bldg.z0 + M.bldg.z1) / 2) < r) return M; return null; },
  // ---------- what's in the cart (or the basket) ----------
  load() { return this.cart ? this.cart : this.basket; },
  count(L = this.load()) { if (!L) return 0; let n = 0; for (const [, k] of L.items) n += k; return n; },
  total(L = this.load()) { if (!L) return 0; let t = 0; for (const [id, k] of L.items) t += GROC[id].price * k; return Math.round(t * 100) / 100; },
  has(id, L = this.load()) { if (!L) return 0; const e = L.items.find(e => e[0] === id); return e ? e[1] : 0; },
  add(id) {
    let L = this.load();
    if (!L) L = this.basket = this.newBasket();
    if (L.paid) { HUD.toast('That\'s paid for. Another cart for the rest.'); return false; }
    const n = this.count(L), cap = L === this.cart ? MKT.cartMax : MKT.basketMax;
    if (n >= cap) { HUD.toast(L === this.cart ? 'The cart\'s full.' : 'The basket\'s full. Take a cart from by the doors.'); return false; }
    const e = L.items.find(e => e[0] === id);
    if (e) e[1]++; else L.items.push([id, 1]);
    MarketGfx.fill(L);
    this.reachT = 0.0001;
    return true;
  },
  take(id) {
    const L = this.load(); if (!L || L.paid) return;
    const e = L.items.find(e => e[0] === id); if (!e) return;
    if (--e[1] <= 0) L.items.splice(L.items.indexOf(e), 1);
    MarketGfx.fill(L);
  },
  newBasket() { const b = { items: [], paid: false, bags: 0, g: MarketGfx.makeBasket(), basket: true }; return b; },
};
// ---------- the cart: take one, push it (Player.updateFoot asks pushing()), let it go, put it back ----------
Object.assign(Market, {
  pushing() { return !!(this.cart && this.cart.held); },
  // a cart turns slowly, and walking back pulls it back without turning round
  pushTurn(P, wx, wz, wl, dt) {
    this.pushBack = false;
    if (wl < 0.1) return;
    const want = Math.atan2(wx, wz), rel = wrapAngle(want - P.h);
    if (Math.abs(rel) > 1.95) { this.pushBack = true; return; }
    P.h = dampAngle(P.h, want, 3.0, dt);
  },
  // where the cart goes for a player at (x, z) facing h: its handle at the hands
  cartAt(x, z, h) { return [x + Math.sin(h) * 0.98, z + Math.cos(h) * 0.98]; },
  cartFree(x, z, h) {
    const s = Math.sin(h), c = Math.cos(h), y = CURB;
    for (const [d, r] of [[0.98, 0.26], [1.36, 0.2], [0.62, 0.22]]) if (!pointFree(x + s * d, z + c * d, r, y)) return false;
    return true;
  },
  // after the player's moved: if the cart would run into something, the player doesn't move (or turn)
  pushCollide(P) {
    if (!this.cart) return;
    if (this.cartFree(P.x, P.z, P.h)) { this.lastH = P.h; return; }
    const h0 = this.lastH !== undefined ? this.lastH : P.h;
    if (P.px0 !== undefined && this.cartFree(P.px0, P.pz0, P.h)) { P.x = P.px0; P.z = P.pz0; }
    else if (P.px0 !== undefined && this.cartFree(P.px0, P.pz0, h0)) { P.x = P.px0; P.z = P.pz0; P.h = h0; }
    else if (this.cartFree(P.x, P.z, h0)) P.h = h0;
    P.vx = P.vz = 0;
    if (!this.bumpT || this.bumpT < 0) { this.bumpT = 0.6; this.rattle(P.x, P.z, 1.4); }
  },
  takeCart(src) {
    const M = this.M;
    let C;
    if (src && src.g) {
      C = src; this.loose.splice(this.loose.indexOf(src), 1);
      // (you step round behind its handle)
      const P = Player, hx = C.x - Math.sin(C.h) * 0.98, hz = C.z - Math.cos(C.h) * 0.98;
      if (pointFree(hx, hz, 0.3, CURB)) { P.x = hx; P.z = hz; } P.h = C.h;
    }
    else {
      if (src === 'in' || src === 'out') { const n = MarketGfx.rowCount(M, src); if (n <= 0) { HUD.toast('None left there.'); return false; } MarketGfx.rowCount(M, src, n - 1); }
      C = { g: MarketGfx.makeCart(), items: [], bags: 0, paid: false, from: src };
    }
    // (a basket's worth goes into it)
    if (this.basket) { for (const [id, k] of this.basket.items) { const e = C.items.find(e => e[0] === id); if (e) e[1] += k; else C.items.push([id, k]); } MarketGfx.dropBasket(this.basket); this.basket = null; }
    C.held = true; this.cart = C; this.lastH = Player.h;
    MarketGfx.fill(C);
    if (Arsenal.cur !== 'fists') Arsenal.select('fists');
    this.rattle(Player.x, Player.z, 1.2);
    HUD.hint('cart', 'Pushing a cart: it turns slowly, and walking back pulls it back. E at a shelf to shop it; Q lets go of the cart.');
    return true;
  },
  letGo(quiet) {
    const C = this.cart; if (!C) return;
    C.held = false; this.cart = null;
    C.t = 0; this.loose.push(C);
    Player.anim.pushW = 0;
    if (!quiet) this.rattle(C.x, C.z, 0.8);
  },
  // back into a line of them (the shopping on it, if it isn't paid for, goes back on the shelves)
  returnCart(C, where) {
    const M = this.M;
    if (C.bags > 0) { HUD.toast('Take your bags out of it first.'); return false; }
    if (C.items.length && !C.paid) HUD.toast('You leave the shopping in it. It goes back on the shelves.');
    const n = MarketGfx.rowCount(M, where);
    MarketGfx.rowCount(M, where, n + 1);
    if (C === this.cart) { this.cart = null; Player.anim.pushW = 0; }
    else this.loose.splice(this.loose.indexOf(C), 1);
    scene.remove(C.g);
    this.rattle(Player.x, Player.z, 1.0);
    if (where === 'out') HUD.toast('Cart returned. Good citizen.');
    return true;
  },
  // the cart's wheels on the floor: a quiet rattle as it rolls, a clatter when it bumps something
  rattle(x, z, k = 1) {
    if (!Audio.ctx || !Audio.ready || !Audio.noise) return;
    const t = Audio.ctx.currentTime;
    for (let i = 0; i < 3; i++) Audio.noise(t + i * 0.03, 0.04, 0.035 * k, 'bandpass', 2400 + Math.random() * 1600, 2.5);
  },
  rollT: 0,
  // every frame: the cart where the hands are (or where it was left), the arms on its handle
  carts(dt) {
    const P = Player, C = this.cart, a = P.anim;
    this.bumpT = (this.bumpT || 0) - dt;
    if (C && C.held) {
      if (P.vehicle || P.rag || P.dead || Game.over || (P.state !== 'foot' && P.state !== 'act') || (P.state === 'foot' && Arsenal.cur !== 'fists')) { this.letGo(); return; }
      if (P.state === 'foot') {
        a.pushW = damp(a.pushW || 0, 1, 8, dt);
        const [x, z] = this.cartAt(P.x, P.z, P.h);
        // (moved somewhere all at once: the cart stays where it was)
        if (C.x !== undefined && Math.hypot(x - C.x, z - C.z) > 3) { this.letGo(true); return; }
        C.x = x; C.z = z; C.h = P.h;
        const sp = Math.hypot(P.vx, P.vz);
        if (sp > 0.3 && (this.rollT -= dt) < 0) { this.rollT = 0.16 - Math.min(0.08, sp * 0.04); this.rattle(x, z, 0.35 + sp * 0.2); }
      }
      C.g.position.set(C.x, groundHeight(C.x, C.z), C.z); C.g.rotation.y = C.h;
    } else if (a.pushW > 0 && !(Acts.cur && Acts.cur.def.cart)) a.pushW = damp(a.pushW, 0, 8, dt);
    for (const L of this.loose) { L.g.position.set(L.x, groundHeight(L.x, L.z), L.z); L.g.rotation.y = L.h; L.t += dt; }
    // the ones left about: collected back into the corral once you're well away (bags and all, if left too long)
    for (const L of [...this.loose]) {
      const d = Math.hypot(L.x - P.x, L.z - P.z);
      if (d > (L.bags ? 260 : 110) || (L.t > 600 && d > 60 && !L.bags)) { if (this.M) MarketGfx.rowCount(this.M, 'out', MarketGfx.rowCount(this.M, 'out') + 1); scene.remove(L.g); this.loose.splice(this.loose.indexOf(L), 1); }
    }
  },
});
// ---------- shopping: what's in front of you, and the shelf's own list ----------
Object.assign(Market, {
  // the department you're standing at (and the shelf to face): an aisle, a case along the back, the produce, the bakery
  zoneAt(M, x, z) {
    for (const A of M.aisles) {
      if (x > A.x0 + 0.1 && x < A.x1 - 0.1 && z > A.z0 - 0.3 && z < A.z1 + 0.3) {
        const west = x - A.x0 < A.x1 - x, h = west ? -Math.PI / 2 : Math.PI / 2;
        if (A.open && x - A.x0 > 1.4) continue;
        return { cat: A.cat, label: `Aisle ${A.n}: ${A.sign.toLowerCase().replace(/ · /g, ', ')}`, h, fx: west ? A.x0 : A.x1, fz: z };
      }
    }
    for (const c of M.coolers) if (x > c.x0 && x < c.x1 && z > c.z1 && z < c.z1 + 1.6) return { cat: c.cat, label: c.cat === 'dairy' ? 'The dairy case' : c.cat === 'meat' ? 'The butcher\'s case' : 'Cold drinks, beer and wine', h: Math.PI, fx: x, fz: c.z1 };
    const K = M.bakery.case;
    if (x > K.x0 && x < K.x1 && z > K.z1 && z < K.z1 + 1.6) return { cat: 'bakery', label: 'The bakery', h: Math.PI, fx: x, fz: K.z1 };
    const Pz = M.prodZone;
    if (x > Pz.x0 && x < Pz.x1 && z > Pz.z0 && z < Pz.z1) {
      // (face the nearest table, the wall case or the bananas)
      let best = null, bd = 9;
      for (const T of M.produce) { const cx = clamp(x, T.x0, T.x1), cz = clamp(z, T.z0, T.z1), d = Math.hypot(cx - x, cz - z); if (d < bd) { bd = d; best = [cx, cz]; } }
      const W = M.prodWall; { const d = W.x0 - x; if (d > 0 && d < bd && z > W.z0 && z < W.z1) { bd = d; best = [W.x0, z]; } }
      const Bn = M.bananas; { const d = Math.hypot(Bn.x - x, Bn.z - z) - 0.8; if (d < bd) { bd = d; best = [Bn.x, Bn.z]; } }
      if (best && bd < 1.6) return { cat: 'produce', label: 'Fresh produce', h: Math.atan2(best[0] - x, best[1] - z), fx: best[0], fz: best[1] };
    }
    return null;
  },
  // the list for a shelf: each thing with its size and price and how many you've got; Add puts one in, from the shelf
  shop(M, Z) {
    const P = Player;
    P.h = Z.h; P.vx = P.vz = 0;
    this.panel = Z;
    const dep = Z.cat;
    HUD.openShop('custom', {
      title: Z.label.replace(/^./, c => c.toUpperCase()),
      sub: () => { const L = this.load(), n = this.count(L); return n ? `In your ${this.cart ? 'cart' : 'basket'}: ${n} thing${n > 1 ? 's' : ''}, ${fmtCents(this.total(L))}. You pay at the checkouts.` : this.cart ? 'Your cart\'s empty. Add what you want; you pay at the checkouts.' : 'A basket from the stack by the doors (up to 12 things), or a cart for more.'; },
      items: () => {
        const out = [];
        for (const [id] of GROCERY[dep]) {
          const G = GROC[id], n = this.has(id);
          out.push({ id: 'g:' + id, name: `${G.name} · ${fmtCents(G.price)}`, desc: `${G.size}${n ? ` · ${n} in your ${this.cart ? 'cart' : 'basket'}` : ''}`, price: 0, btnText: 'Add', keepOpen: true, custom: () => this.add(id) });
        }
        for (const [id] of GROCERY[dep]) if (this.has(id)) out.push({ id: 'p:' + id, name: `Put back: ${GROC[id].name}`, desc: `${this.has(id)} in your ${this.cart ? 'cart' : 'basket'}`, price: 0, btnText: 'Put back', keepOpen: true, custom: () => { this.take(id); this.reachT = 0.0001; } });
        return out;
      },
    });
  },
  // while the shelf's list is open: you face the shelf, and each thing you add you reach for and put in
  shopping(dt) {
    const P = Player, a = P.anim;
    if (this.panel && !HUD.shopOpen) { this.panel = null; a.reach = 0; }
    if (!this.panel) return;
    P.h = dampAngle(P.h, this.panel.h, 8, dt);
    if (this.reachT > 0) {
      this.reachT += dt;
      const t = this.reachT, k = t < 0.35 ? smooth01(t / 0.35) : t < 0.55 ? 1 : 1 - smooth01((t - 0.55) / 0.35);
      a.reach = k * 0.85; a.reachArm = 1;
      if (t > 0.9) { this.reachT = 0; a.reach = 0; }
    }
  },
});
// ---------- the checkout ----------
Object.assign(Market, {
  // the lanes open: two by day, one early and late
  lanesOpen(M) { const h = Time.hour; return !this.isOpen(M) ? [] : (h >= 21 || h < 8) ? [0] : [0, 1]; },
  laneNear(M, x, z) {
    for (const L of M.lanes) if (x > L.lx + 0.4 && x < L.lx + 2.7 && z > L.z0 - 1.8 && z < L.z0 + 1.0) return L;
    return null;
  },
  cashierAt(L) { const s = this.staff.find(s => s.role === 'cashier' && s.lane === L.i && !s.p.removed); return s ? s.p : null; },
  // a beep at the scanner, the chirp of a card going through, the till's drawer
  beep(x, z, ok = true) {
    if (!Audio.ctx || !Audio.ready || !Audio.tone) return;
    const t = Audio.ctx.currentTime;
    if (ok === 'card') { Audio.tone(t, 1320, 0.07, 0.05, 'square', null, 0.005); Audio.tone(t + 0.09, 1760, 0.1, 0.05, 'square', null, 0.005); return; }
    Audio.tone(t, ok ? 2350 : 300, 0.06, 0.045, 'square', null, 0.004);
  },
  checkout(M, L) {
    const C = this.cart, Bk = this.basket, Ld = C || Bk, P = Player;
    if (!Ld || !Ld.items.length || Ld.paid) return false;
    if (!this.lanesOpen(M).includes(L.i)) { HUD.toast(`Lane ${L.n} is closed.`); return true; }
    const total = this.total(Ld), n = this.count(Ld);
    if (!Money.can(total)) { HUD.toast(`That comes to ${fmtCents(total)}, more than you've got. Put something back.`); return true; }
    const Y = CURB, top = Y + 0.86, lx = L.lx, za = L.z0, cash = this.cashierAt(L);
    // (whoever's at this lane now finishes up and goes)
    for (const s of this.shoppers) if (s.job && s.job.lane === L && s.job.ph !== 'leave') { s.job.ph = 'leave'; s.job.path = null; }
    const list = []; for (const [id, k] of Ld.items) for (let i = 0; i < k; i++) list.push(id);
    const S = this.co = { M, L, Ld, list, belt: [], inHand: [], scanned: 0, bagged: 0, running: 0, total, n, paid: false, cash, bags: Math.max(1, Math.ceil(n / MKT.perBag)) };
    const trips = Math.min(7, Math.max(1, Math.ceil(list.length / 2))), per = Math.ceil(list.length / trips), TT = 0.95;
    const unload = [L.unload.x, L.unload.z], entry = [L.entry.x, L.entry.z], pay = [L.pay.x, L.pay.z];
    const beltX = lx + 0.12, beltY = top + 0.035;
    const cartPt = (C2) => [C2.x, Y + 0.86, C2.z - 0.12];
    // the rest of the body while the hands do the work
    const restL = () => { const s = Math.sin(P.h), c = Math.cos(P.h); return [P.x + s * 0.25 + c * 0.2, P.y + 0.95, P.z + c * 0.25 - s * 0.2]; };
    const restR = () => { const s = Math.sin(P.h), c = Math.cos(P.h); return [P.x + s * 0.25 - c * 0.2, P.y + 0.95, P.z + c * 0.25 + s * 0.2]; };
    const mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
    const arc = (a, b, u, lift = 0.12) => { const p = mix(a, b, smooth01(u)); p[1] += Math.sin(u * Math.PI) * lift; return p; };
    const ik = (rig, i, p) => { const s = Math.sin(P.h), c = Math.cos(P.h), side = i === 0 ? 1 : -1; rig.armIK(i, p[0], p[1], p[2], c * side * 0.6, -0.8, -s * side * 0.6); };
    const steps = [];
    // 1. into the lane: up to the entry and in, the cart ahead; it's left standing past the end of the belt
    const pathA = [[P.x, P.z]];
    if (Math.hypot(P.x - entry[0], P.z - entry[1]) > 0.4 && P.z < entry[1] + 0.3) pathA.push(entry);
    pathA.push(unload);
    const segs = []; let tot = 0; for (let k = 1; k < pathA.length; k++) { const d = Math.hypot(pathA[k][0] - pathA[k - 1][0], pathA[k][1] - pathA[k - 1][1]); segs.push(d); tot += d; }
    const dur1 = clamp(tot / 1.15, 0.8, 6) + 0.5;
    steps.push({ label: 'Into the lane', dur: dur1, cam: Math.PI * 0.75, pitch: 0.28,
      drive: (a, dt, A) => {
        const wt = dur1 - 0.5, u = clamp(A.t / wt, 0, 1);
        let d = u * tot, k = 0; while (k < segs.length - 1 && d > segs[k]) { d -= segs[k]; k++; }
        const v = clamp(d / (segs[k] || 1), 0, 1), x = lerp(pathA[k][0], pathA[k + 1][0], v), z = lerp(pathA[k][1], pathA[k + 1][1], v);
        P.x = x; P.z = z; P.y = groundHeight(x, z);
        const want = A.t < wt ? Math.atan2(pathA[k + 1][0] - pathA[k][0], pathA[k + 1][1] - pathA[k][1]) : -Math.PI / 2;
        if (A.t < wt) P.h = dampAngle(P.h, want, 6, dt);
        else P.h = dampAngle(P.h, -Math.PI / 2, 7, dt);
        if (C) { if (A.t < wt) { const [cx, cz] = this.cartAt(P.x, P.z, P.h); C.x = cx; C.z = cz; C.h = P.h; a.pushW = 1; } else a.pushW = damp(a.pushW, 0, 10, dt); }
        return A.t < wt ? 1.15 : 0;
      },
      leave: () => { P.anim.pushW = 0; if (C) { C.x = unload[0]; C.z = unload[1] + 0.98; C.h = 0; } } });
    // 2. onto the belt, a handful at a time: out of the cart (or the basket) with the left hand, both hands to put it down
    const dur2 = trips * TT + 0.3;
    let tripDone = -1, picked = -1;
    steps.push({ label: 'Onto the belt', dur: dur2, x: unload[0], z: unload[1], h: -Math.PI / 2, cam: -Math.PI / 2 + Math.PI + 0.55, pitch: 0.32, ease: 0.3,
      view: { dist: 2.5, ty: 1.0, side: 0.4, at: [lx + 0.3, za + 1.4] },
      drive: (a, dt, A) => {
        const k = Math.floor(A.t / TT), u = (A.t % TT) / TT;
        if (k < trips && u > 0.36 && picked < k) {
          picked = k;
          const ids = list.slice(k * per, (k + 1) * per);
          S.inHand = ids.map(id => { const m = MarketGfx.itemMesh(id); scene.add(m); return { id, m }; });
          // (the cart shows what's left)
          const left = list.slice((k + 1) * per); this.showLeft(Ld, left);
        }
        if (k < trips && u > 0.74 && tripDone < k) {
          tripDone = k;
          S.inHand.forEach((h, j) => { S.belt.push({ id: h.id, m: h.m, z: za + 0.55 + j * 0.18 + (k % 2) * 0.1, x: beltX + (j % 2 ? 0.08 : -0.06) }); });
          S.inHand = [];
          MarketGfx.rustle && MarketGfx.rustle();
        }
        return 0;
      },
      ik: (rig, A) => {
        const k = Math.floor(A.t / TT), u = (A.t % TT) / TT;
        if (k >= trips) return;
        const src = C ? cartPt(C) : this.basketPt(), dst = [beltX, beltY + 0.08, za + 0.65 + (k % 3) * 0.22];
        const rl = restL(), rr = restR();
        const L0 = u < 0.36 ? arc(rl, src, u / 0.36, 0.08) : u < 0.74 ? arc(src, dst, (u - 0.36) / 0.38, 0.18) : arc(dst, rl, (u - 0.74) / 0.26, 0.05);
        ik(rig, 0, L0);
        if (u > 0.45 && u < 0.82) ik(rig, 1, mix(rr, [dst[0], dst[1], dst[2] - 0.14], Math.sin((u - 0.45) / 0.37 * Math.PI)));
        S.inHand.forEach((h, j) => { h.m.position.set(L0[0] + (j - (S.inHand.length - 1) / 2) * 0.09, L0[1] - 0.06, L0[2]); h.m.rotation.y = P.h; });
      },
      done: () => { for (const h of S.inHand) S.belt.push({ id: h.id, m: h.m, z: za + 0.6, x: beltX }); S.inHand = []; for (let i = (picked + 1) * per; i < list.length; i++) { const m = MarketGfx.itemMesh(list[i]); scene.add(m); S.belt.push({ id: list[i], m, z: za + 0.5 - (i % 6) * 0.05, x: beltX }); } this.showLeft(Ld, []); } });
    // 3. the cashier rings it up (the belt bringing each thing to her); you take the cart on to the end of the lane
    const nScan = Math.min(list.length, 14), ST = 0.55, dur3 = nScan * ST + 1.8;
    steps.push({ label: 'Ringing it up', dur: dur3, cam: Math.PI * 0.62, pitch: 0.3, ease: 0.3,
      view: { dist: 3.0, ty: 1.05, side: -0.2, at: [lx - 0.1, L.scan.z] },
      enter: () => { if (S.cash) { Brain.bark(S.cash, pick(MK_LINES.hello), 2.2); S.cash.ikHook = (rig, dt2) => this.cashierIK(rig, S); } S.t3 = 0; },
      drive: (a, dt, A) => {
        S.t3 = A.t;
        // (the walk on, the cart ahead, then turning to the card reader)
        const wd = 1.9;
        if (A.t < wd) {
          const u = smooth01(A.t / wd), z = lerp(unload[1], pay[1], u);
          P.x = unload[0]; P.z = z; P.y = groundHeight(P.x, z); P.h = dampAngle(P.h, 0, 9, dt);
          if (C) { C.x = P.x; C.z = z + 0.98; C.h = 0; a.pushW = 1; }
          return 1.0;
        }
        a.pushW = damp(a.pushW, 0, 8, dt);
        P.h = dampAngle(P.h, -Math.PI / 2, 6, dt);
        return 0;
      },
      prompt: (key) => `Checkout: ringing it up, ${fmtCents(S.running)} &nbsp; ${key('E')} Skip`,
      leave: () => { P.anim.pushW = 0; if (C) { C.x = pay[0]; C.z = pay[1] + 0.98; C.h = 0; } } });
    // 4. paying: the card on the reader, the chirp, the receipt
    steps.push({ label: 'Paying', dur: 2.3, x: pay[0], z: pay[1], h: -Math.PI / 2, cam: Math.PI * 0.55, pitch: 0.26, ease: 0.3,
      view: { dist: 2.3, ty: 1.05, side: 0.3, at: [L.reader.x, L.reader.z] },
      enter: () => { this.scanAll(S); if (S.cash) Brain.bark(S.cash, `${pick(MK_LINES.total)} ${fmtCents(total)}.`, 2.2); },
      drive: (a, dt, A) => {
        if (A.t > 0.85 && !S.paid) { S.paid = true; this.beep(L.reader.x, L.reader.z, 'card'); this.pay(S); }
        if (A.t > 1.5 && !S.bye) { S.bye = true; if (S.cash) Brain.bark(S.cash, pick(MK_LINES.bye), 2.4); }
        return 0;
      },
      ik: (rig, A) => { const t = A.t, rd = [L.reader.x + 0.04, top + 0.19, L.reader.z - 0.03], rr = restR(); const u = t < 0.6 ? smooth01(t / 0.6) : t < 1.1 ? 1 : 1 - smooth01((t - 1.1) / 0.5); ik(rig, 1, mix(rr, rd, u)); } });
    // 5. the bags off the carousel and into the cart (or into your hands, shopping with a basket)
    const nb = S.bags, BT = 0.8, bt = Math.min(nb, 4);
    steps.push({ label: C ? 'Bags into the cart' : 'Taking the bags', dur: (C ? bt * BT : 1.2) + 0.3, cam: Math.PI * 0.55, pitch: 0.26, ease: 0.3,
      view: { dist: 2.4, ty: 1.0, side: 0.5, at: [lx + 0.5, L.bag.z] },
      enter: () => { if (!S.paid) { S.paid = true; this.pay(S); } this.scanAll(S); },
      drive: (a, dt, A) => {
        if (C) { const k = Math.floor(A.t / BT), u = (A.t % BT) / BT; if (k < bt && u > 0.7 && (S.bagIn || 0) <= k) { S.bagIn = k + 1; Ld.bags = Math.min(nb, Math.round((k + 1) / bt * nb)); MarketGfx.fill(Ld); } }
        return 0;
      },
      ik: (rig, A) => {
        const car = [lx + 0.12, top + 0.28, L.bag.z - 0.1], rl = restL(), rr = restR();
        if (!C) { const u = clamp(A.t / 1.1, 0, 1), k = Math.sin(u * Math.PI); ik(rig, 0, mix(rl, car, k)); ik(rig, 1, mix(rr, [car[0], car[1], car[2] + 0.15], k)); return; }
        const k = Math.floor(A.t / BT), u = (A.t % BT) / BT; if (k >= bt) return;
        const dst = [C.x, Y + 1.0, C.z - 0.2];
        const L0 = u < 0.4 ? arc(rl, car, u / 0.4, 0.06) : u < 0.8 ? arc(car, dst, (u - 0.4) / 0.4, 0.2) : arc(dst, rl, (u - 0.8) / 0.2, 0.05);
        ik(rig, 0, L0);
        if (!S.bagMesh) { S.bagMesh = MarketGfx.bagMesh(); scene.add(S.bagMesh); }
        S.bagMesh.visible = u > 0.4 && u < 0.8; S.bagMesh.position.set(L0[0], L0[1] - 0.42, L0[2]); S.bagMesh.rotation.y = P.h;
      },
      leave: () => { if (S.bagMesh) { scene.remove(S.bagMesh); S.bagMesh = null; } } });
    Acts.start({ name: 'Checkout', smooth: true, cart: true, steps, end: { x: pay[0], z: pay[1], h: 0 },
      done: () => this.checkoutDone(S),
      cancel: () => this.checkoutCancel(S) });
    if (C) C.held = true;
    return true;
  },
  // where the basket on your arm is (for the hand going into it)
  basketPt() { const P = Player, s = Math.sin(P.h), c = Math.cos(P.h); return [P.x + s * 0.2 + c * 0.32, P.y + 0.75, P.z + c * 0.2 - s * 0.32]; },
  // the cart (or basket) shows only what's left in it
  showLeft(Ld, ids) { const keep = Ld.items; const L2 = { g: Ld.g, items: [], basket: Ld.basket, bags: 0 }; for (const id of ids) { const e = L2.items.find(e => e[0] === id); if (e) e[1]++; else L2.items.push([id, 1]); } MarketGfx.fill(L2); Ld.items = keep; },
  // the cashier's hands: the next thing off the end of the belt, over the scanner (beep), into the bag
  cashierIK(rig, S) {
    const p = S.cash; if (!p || p.removed) return;
    const L = S.L, top = CURB + 0.86, t = (S.t3 || 0) - 0.6, ST = 0.55;
    const s = Math.sin(p.h), c = Math.cos(p.h);
    // (her right hand does the work; the left rests on the counter's edge)
    const rest = [p.x + s * 0.32 - c * 0.18, p.y + 0.98, p.z + c * 0.32 + s * 0.18], restL = [p.x + s * 0.3 + c * 0.2, p.y + 0.96, p.z + c * 0.3 - s * 0.2];
    rig.armIK(0, restL[0], restL[1], restL[2], c * 0.6, -0.8, -s * 0.6);
    if (t < 0 || S.scanned >= Math.min(S.list.length, 14)) { rig.armIK(1, rest[0], rest[1], rest[2], -c * 0.6, -0.8, s * 0.6); return; }
    const j = Math.floor(t / ST), u = (t % ST) / ST;
    const pick = [L.lx - 0.2, top + 0.07, L.belt.z1 + 0.1], scan = [L.lx - 0.05, top + 0.12, L.scan.z], bag = [L.lx - 0.1, top + 0.22, L.bag.z - 0.3];
    const mix = (a, b, v) => { const w = smooth01(v); return [lerp(a[0], b[0], w), lerp(a[1], b[1], w) + Math.sin(v * Math.PI) * 0.05, lerp(a[2], b[2], w)]; };
    const h = u < 0.3 ? mix(j === 0 ? rest : bag, pick, u / 0.3) : u < 0.6 ? mix(pick, scan, (u - 0.3) / 0.3) : mix(scan, bag, (u - 0.6) / 0.4);
    rig.armIK(1, h[0], h[1], h[2], -c * 0.6, -0.8, s * 0.6);
    // the thing in her hand, the beep, the bag
    const it = S.belt[0];
    if (it && u >= 0.3 && j === S.scanned) { it.m.position.set(h[0], h[1] - 0.04, h[2]); it.held = true; if (u > 0.45 && !it.beeped) { it.beeped = true; this.beep(L.lx, L.scan.z); S.running = Math.round((S.running + GROC[it.id].price) * 100) / 100; } }
    if (it && j === S.scanned && u > 0.95) { scene.remove(it.m); S.belt.shift(); S.scanned++; }
    if (j > S.scanned && it) { scene.remove(it.m); S.belt.shift(); S.scanned++; }
  },
  // anything left on the belt goes through at once (a skip, or a big shop)
  scanAll(S) { for (const it of S.belt) scene.remove(it.m); S.belt = []; S.running = S.total; S.scanned = S.list.length; },
  // the belt carries what's on it toward the cashier, each thing stopping behind the one in front
  belt(dt) {
    const S = this.co; if (!S) return;
    let front = S.L.belt.z1 - 0.08;
    for (const it of S.belt) {
      if (it.held) continue;
      it.z = Math.min(it.z + 0.42 * dt, front);
      front = it.z - 0.17;
      it.m.position.set(it.x, CURB + 0.89, it.z); it.m.rotation.y = Math.PI / 2;
    }
  },
  pay(S) {
    const Ld = S.Ld;
    if (Ld.paid) return;
    Money.pay(S.total);
    Audio.cash && Audio.cash();
    Ld.paid = true; Ld.bagItems = Ld.items.map(e => e.slice()); Ld.items = []; Ld.bags = 0;
    Save.d.stats.groceries = (Save.d.stats.groceries || 0) + S.total;
    HUD.toast(`Harbor Fresh: ${S.n} item${S.n > 1 ? 's' : ''}, ${fmtCents(S.total)}. Thank you!`);
  },
  checkoutDone(S) {
    const Ld = S.Ld, C = this.cart;
    if (!Ld.paid) this.pay(S);
    this.scanAll(S);
    for (const h of S.inHand) scene.remove(h.m);
    if (S.bagMesh) scene.remove(S.bagMesh);
    if (S.cash) S.cash.ikHook = null;
    Ld.bags = S.bags;
    if (Ld === C) { C.held = true; MarketGfx.fill(C); }
    else { MarketGfx.dropBasket(Ld); this.basket = null; this.carryBags(Ld.bagItems, Ld.bags); }
    this.co = null;
    HUD.hint('bags', 'Paid. Push the cart out to your car and E at the trunk to load the bags (or E at the cart to carry them).');
  },
  checkoutCancel(S) {
    const Ld = S.Ld;
    for (const it of S.belt) scene.remove(it.m);
    for (const h of S.inHand) scene.remove(h.m);
    if (S.bagMesh) scene.remove(S.bagMesh);
    if (S.cash) S.cash.ikHook = null;
    if (Ld.paid) { Ld.bags = S.bags; } 
    MarketGfx.fill(Ld);
    if (this.cart) this.cart.held = true;
    this.co = null;
  },
});
// ---------- the way round inside: a grid of where a person with a cart fits, and the shortest way across it ----------
Object.assign(Market, {
  grid(M) {
    if (this.grids.has(M)) return this.grids.get(M);
    const I = M.inner, V = M.vest, res = 0.5, x0 = I.x0, z0 = I.z0, nx = Math.ceil((I.x1 - I.x0) / res), nz = Math.ceil((V.z1 + 4 - I.z0) / res);
    const free = new Uint8Array(nx * nz), y = CURB;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + (i + 0.5) * res, z = z0 + (j + 0.5) * res;
      const inside = z < I.z1 - 0.2, door = Math.abs(x - M.doorX) < 0.8 && z < V.z1 + 4;
      if (!inside && !door) continue;
      // (the doors themselves don't count: they open)
      if (door && z > I.z1 - 0.6) { free[j * nx + i] = 1; continue; }
      free[j * nx + i] = pointFree(x, z, 0.42, y) ? 1 : 0;
    }
    const G = { x0, z0, res, nx, nz, free };
    this.grids.set(M, G);
    return G;
  },
  cell(G, x, z) { return [clamp(Math.floor((x - G.x0) / G.res), 0, G.nx - 1), clamp(Math.floor((z - G.z0) / G.res), 0, G.nz - 1)]; },
  // the nearest free cell to (x, z)
  freeNear(G, i, j) {
    if (G.free[j * G.nx + i]) return [i, j];
    for (let r = 1; r < 8; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= G.nx || b >= G.nz) continue;
      if (G.free[b * G.nx + a]) return [a, b];
    }
    return null;
  },
  // A* over the grid, then pulled tight (any corner you can see past is cut)
  path(M, ax, az, bx, bz) {
    const G = this.grid(M), N = G.nx * G.nz;
    let [i0, j0] = this.cell(G, ax, az), [i1, j1] = this.cell(G, bx, bz);
    const s0 = this.freeNear(G, i0, j0), s1 = this.freeNear(G, i1, j1);
    if (!s0 || !s1) return [[bx, bz]];
    [i0, j0] = s0; [i1, j1] = s1;
    const start = j0 * G.nx + i0, goal = j1 * G.nx + i1;
    const g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N);
    const heap = [], push = (k, f) => { heap.push([f, k]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = 2 * c + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; c = m; } } return top[1]; };
    const hh = (k) => { const i = k % G.nx, j = (k / G.nx) | 0, dx = Math.abs(i - i1), dz = Math.abs(j - j1); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    g[start] = 0; push(start, hh(start));
    let it = 0;
    while (heap.length && it++ < 20000) {
      const k = pop(); if (done[k]) continue; done[k] = 1;
      if (k === goal) break;
      const i = k % G.nx, j = (k / G.nx) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= G.nx || b >= G.nz) continue;
        const q = b * G.nx + a; if (!G.free[q] || done[q]) continue;
        if (di && dj && (!G.free[j * G.nx + a] || !G.free[b * G.nx + i])) continue;
        const ng = g[k] + (di && dj ? 1.414 : 1);
        if (ng < g[q]) { g[q] = ng; from[q] = k; push(q, ng + hh(q)); }
      }
    }
    if (from[goal] < 0 && goal !== start) return [[bx, bz]];
    const cells = []; for (let k = goal; k >= 0 && k !== start; k = from[k]) cells.push(k); cells.reverse();
    const pts = cells.map(k => [G.x0 + ((k % G.nx) + 0.5) * G.res, G.z0 + (((k / G.nx) | 0) + 0.5) * G.res]);
    pts.push([bx, bz]);
    // (pulled tight: skip every point you can see past)
    const see = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(d / 0.25); for (let s2 = 1; s2 < n; s2++) { const [ci, cj] = this.cell(G, lerp(p[0], q[0], s2 / n), lerp(p[1], q[1], s2 / n)); if (!G.free[cj * G.nx + ci]) return false; } return true; };
    const out = []; let cur = [ax, az], k = 0;
    while (k < pts.length) { let far = k; for (let q = pts.length - 1; q > k; q--) if (see(cur, pts[q])) { far = q; break; } cur = pts[far]; out.push(cur); k = far + 1; }
    return out;
  },
});
// ---------- the staff: a cashier at each open lane, the baker, someone stocking shelves ----------
Object.assign(Market, {
  staffUp(M, near) {
    const want = near && this.isOpen(M);
    if (!want) { if (this.staff.length) { for (const s of this.staff) if (!s.p.removed) s.p.remove(); this.staff = []; } for (let i = 0; i < M.lanes.length; i++) MarketGfx.setLane(M, i, false); return; }
    this.staff = this.staff.filter(s => !s.p.removed && !s.p.dead);
    const open = this.lanesOpen(M);
    for (let i = 0; i < M.lanes.length; i++) MarketGfx.setLane(M, i, open.includes(i));
    for (const s of [...this.staff]) if (s.role === 'cashier' && !open.includes(s.lane) && !(this.co && this.co.cash === s.p)) { s.p.remove(); this.staff.splice(this.staff.indexOf(s), 1); }
    // (the cashier stands right up against her counter: only a small clearance asked)
    const put = (x, z, h, look, role, extra = {}) => { if (!pointFree(x, z, 0.1, CURB)) return; const p = Peds.spawnAt(x, z, { h, look, state: 'idle', tag: 'market', noMind: true }); p.timer = 1e9; p.standH = h; p.marketStaff = role; this.staff.push(Object.assign({ p, role, x, z, h }, extra)); };
    for (const i of open) if (!this.staff.find(s => s.role === 'cashier' && s.lane === i)) { const c = M.lanes[i].cashier; put(c.x, c.z, c.h, MK_STAFF(), 'cashier', { lane: i }); }
    if (!this.staff.find(s => s.role === 'baker')) { const b = M.baker; put(b.x, b.z, b.h, fillLook({ shirt: '#f4f2ec', pants: '#2a2c30', jacket: false, shorts: false, skirt: null, dress: false, hat: 'cap', hatCol: '#f4f2ec', carry: null, phone: false, long: false }), 'baker'); }
    if (!this.staff.find(s => s.role === 'stock')) {
      const A = M.aisles[Math.floor(Math.random() * 6)], z = lerp(A.z0 + 1, A.z1 - 1, Math.random()), west = Math.random() < 0.5;
      put(west ? A.x0 + 0.45 : A.x1 - 0.45, z, west ? -Math.PI / 2 : Math.PI / 2, MK_STAFF(), 'stock');
    }
  },
  // what the staff do: the cashier faces the counter (and scans a shopper's things through), the baker turns
  // between the case and the racks, the stocker kneels at the shelf putting things up
  staffAct(M, dt) {
    for (const s of this.staff) {
      const p = s.p; if (p.removed || p.state !== 'idle') { if (s.p) s.p.ikHook = null; continue; }
      p.timer = 1e9;
      if (s.role === 'stock') { p.crouched = true; p.wantH = s.h; s.t = (s.t || 0) + dt; p.anim.reach = Math.max(0, Math.sin(s.t * 1.6)) * 0.7; p.anim.reachArm = 1; continue; }
      if (s.role === 'baker') { s.t = (s.t || 0) + dt; p.wantH = Math.sin(s.t * 0.15) > 0.6 ? Math.PI : 0; if (Math.random() < dt * 0.02 && Math.hypot(Player.x - p.x, Player.z - p.z) < 6) Brain.bark(p, pick(MK_LINES.baker), 2.5); continue; }
      if (s.role === 'cashier') {
        p.wantH = s.h;
        if (this.co && this.co.cash === p) continue;
        const busy = this.shoppers.some(q => q.job && q.job.lane === M.lanes[s.lane] && q.job.ph === 'scan');
        if (busy) { s.t = (s.t || 0) + dt; p.ikHook = (rig) => this.cashierLoop(rig, p, M.lanes[s.lane], s.t); }
        else p.ikHook = null;
      }
    }
  },
  // scanning a shopper's things through: the same three moves on a loop, a beep each time round
  cashierLoop(rig, p, L, t) {
    const top = CURB + 0.86, u = (t % 0.8) / 0.8, s = Math.sin(p.h), c = Math.cos(p.h);
    const pick = [L.lx - 0.2, top + 0.07, L.belt.z1 + 0.1], scan = [L.lx - 0.05, top + 0.12, L.scan.z], bag = [L.lx - 0.1, top + 0.22, L.bag.z - 0.3];
    const mx = (a, b, v) => { const w = smooth01(v); return [lerp(a[0], b[0], w), lerp(a[1], b[1], w), lerp(a[2], b[2], w)]; };
    const h = u < 0.3 ? mx(bag, pick, u / 0.3) : u < 0.6 ? mx(pick, scan, (u - 0.3) / 0.3) : mx(scan, bag, (u - 0.6) / 0.4);
    rig.armIK(1, h[0], h[1], h[2], -c * 0.6, -0.8, s * 0.6);
    const k = Math.floor(t / 0.8 + 0.55);
    if (k !== p._beepK) { p._beepK = k; if (Math.hypot(Player.x - p.x, Player.z - p.z) < 14) this.beep(L.lx, L.scan.z); }
  },
});
// ---------- the shoppers: in through the doors with a cart (or a basket), round a few aisles stopping to take
// things off the shelves, through a checkout and out to the lot ----------
Object.assign(Market, {
  // somewhere to stop and shop: a spot in an aisle facing a shelf, at a case along the back, at the produce or the bakery
  stopSpot(M) {
    const r = Math.random();
    if (r < 0.62) {
      const A = M.aisles[Math.floor(Math.random() * 6)], west = Math.random() < 0.5, z = lerp(A.z0 + 0.8, A.z1 - 0.8, Math.random());
      if (Math.abs(z - (M.cross.z0 + M.cross.z1) / 2) < 1.6) return this.stopSpot(M);
      return { x: west ? A.x0 + 0.62 : A.x1 - 0.62, z, h: west ? -Math.PI / 2 : Math.PI / 2 };
    }
    if (r < 0.85) { const c = M.coolers[Math.floor(Math.random() * 3)]; return { x: lerp(c.x0 + 0.8, c.x1 - 0.8, Math.random()), z: c.z1 + 0.65, h: Math.PI }; }
    if (r < 0.94) { const T = M.produce[Math.floor(Math.random() * M.produce.length)], north = Math.random() < 0.5; return { x: lerp(T.x0 + 0.5, T.x1 - 0.5, Math.random()), z: north ? T.z0 - 0.65 : T.z1 + 0.65, h: north ? 0 : Math.PI }; }
    const K = M.bakery.case; return { x: lerp(K.x0 + 0.6, K.x1 - 0.6, Math.random()), z: K.z1 + 0.7, h: Math.PI };
  },
  spawnShopper(M, inside) {
    const look = fillLook({ wealth: randi(0, 2) });
    look.carry = null; look.phone = false;
    let x, z, h;
    if (inside) { const s2 = this.stopSpot(M); x = s2.x; z = s2.z; h = s2.h; }
    else { x = M.doorX + rand(-0.4, 0.4); z = M.vest.z1 + 4.5; h = Math.PI; }
    if (!pointFree(x, z, 0.3, CURB)) return null;
    const p = Peds.spawnAt(x, z, { h, look, state: 'ems', tag: 'market', noMind: true });
    const withCart = Math.random() < 0.65;
    const J = p.job = { market: true, M, ph: inside ? 'shop' : 'in', stops: [], t: 0, items: [], cart: null, basket: null };
    for (let k = randi(2, 4); k > 0; k--) J.stops.push(this.stopSpot(M));
    if (withCart) { J.cart = { g: MarketGfx.makeCart(), items: [] }; }
    else { J.basket = { g: MarketGfx.makeBasket(), items: [], basket: true }; }
    if (inside) this.shopperFill(J, randi(2, 6));
    this.shoppers.push(p);
    return p;
  },
  // a few things off the shelf into their cart
  shopperFill(J, n) {
    const L = J.cart || J.basket, ids = Object.keys(GROC);
    if (!L) return;
    for (let k = 0; k < n; k++) { const id = ids[Math.floor(Math.random() * ids.length)], e = L.items.find(e => e[0] === id); if (e) e[1]++; else L.items.push([id, 1]); }
    MarketGfx.fill(L);
  },
  shoppersUp(M, near, dt) {
    const live = near && this.isOpen(M) && !Game.over;
    for (const p of [...this.shoppers]) {
      if (p.removed || p.dead || !live || (p.job && p.job.ph === 'gone')) { this.dropShopper(p); continue; }
      // (frightened off: their cart's left where it stood; a look round at a noise and they shop on)
      if (p.job && p.state !== 'ems' && !(MKT_LOOK.has(p.state) && p.mind && p.mind.react)) { const J = p.job; if (J.cart) { this.loose.push(Object.assign(J.cart, { x: J.cart.g.position.x, z: J.cart.g.position.z, h: J.cart.g.rotation.y, t: 0, paid: false, bags: 0 })); J.cart = null; } if (J.basket) { MarketGfx.dropBasket(J.basket); J.basket = null; } p.job = null; p.tag = null; this.shoppers.splice(this.shoppers.indexOf(p), 1); }
    }
    if (!live) return;
    if (!this.seeded) { this.seeded = true; for (let k = 0; k < 4; k++) this.spawnShopper(M, true); }
    if ((this.spawnT -= dt) <= 0) { this.spawnT = rand(7, 16); if (this.shoppers.length < MKT.shoppers) this.spawnShopper(M, false); }
  },
  dropShopper(p) {
    // (on the way back to it after a look round: their trip's kept with them)
    const J = p.job && p.job.back ? p.job.back.job : p.job;
    if (J) { if (J.cart) { scene.remove(J.cart.g); J.cart = null; } if (J.basket) { MarketGfx.dropBasket(J.basket); J.basket = null; } }
    if (!p.removed) p.remove();
    const i = this.shoppers.indexOf(p); if (i >= 0) this.shoppers.splice(i, 1);
  },
  // walking a path: the next point, and the cart in front of them the whole way
  follow(p, J, dt, sp) {
    if (!J.path || !J.path.length) return true;
    const q = J.path[0];
    if (Emergency.walkTo(p, q[0], q[1], sp, dt)) J.path.shift();
    return !J.path.length;
  },
  goTo(p, J, x, z) { J.path = this.path(J.M, p.x, p.z, x, z); },
  // the cart (or basket) where it should be: in front, its handle in their hands; or parked
  shopperCart(p, J) {
    const a = p.anim;
    if (J.cart) {
      const park = J.park;
      const x = park ? park[0] : p.x + Math.sin(p.h) * 0.95, z = park ? park[1] : p.z + Math.cos(p.h) * 0.95, h = park ? park[2] : p.h;
      J.cart.g.position.set(x, groundHeight(x, z), z); J.cart.g.rotation.y = h;
      a.pushW = damp(a.pushW || 0, park ? 0 : 1, 6, 1 / 60);
    } else if (J.basket) {
      const s = Math.sin(p.h), c = Math.cos(p.h), x = p.x + c * 0.28 + s * 0.08, z = p.z - s * 0.28 + c * 0.08;
      J.basket.g.position.set(x, p.y + 0.62, z); J.basket.g.rotation.y = p.h + Math.PI / 2;
    }
  },
  shopperAI(p, J, dt) {
    const M = J.M; J.t += dt;
    const sp = J.cart ? 1.0 : 1.25;
    this.shopperCart(p, J);
    switch (J.ph) {
      case 'in': {
        if (!J.path) this.goTo(p, J, M.doorX + rand(-0.6, 0.6), M.inner.z1 - 2.2);
        if (this.follow(p, J, dt, sp)) { J.ph = 'shop'; J.path = null; }
        break;
      }
      case 'shop': {
        const s2 = J.stops[0];
        if (!s2) { J.ph = 'queue'; J.path = null; break; }
        if (!J.path) this.goTo(p, J, s2.x, s2.z);
        if (this.follow(p, J, dt, sp)) { J.ph = 'browse'; J.t = 0; J.path = null; J.dur = rand(3, 7); if (J.cart) J.park = [J.cart.g.position.x, J.cart.g.position.z, J.cart.g.rotation.y]; }
        break;
      }
      case 'browse': {
        const s2 = J.stops[0];
        p.wantH = s2.h;
        // (the cart pulled to one side, out of the aisle's middle)
        p.anim.reach = Math.max(0, Math.sin(J.t * 1.8)) * 0.8; p.anim.reachArm = 1;
        if (J.t > 1.2 && !J.took) { J.took = true; this.shopperFill(J, randi(1, 3)); }
        if (J.t > J.dur) { J.stops.shift(); J.took = false; J.ph = 'shop'; p.anim.reach = 0; J.park = null; if (Math.random() < 0.15 && Math.hypot(Player.x - p.x, Player.z - p.z) < 8) Brain.bark(p, pick(MK_LINES.shopper), 2.6); }
        break;
      }
      case 'queue': {
        // the open lane with the fewest at it (not the one you're using)
        if (!J.lane) {
          const open = this.lanesOpen(M).map(i => M.lanes[i]).filter(L => !(this.co && this.co.L === L));
          if (!open.length) { J.ph = 'leave'; break; }
          J.lane = open.reduce((a, b) => this.shoppers.filter(q => q.job && q.job.lane === a).length <= this.shoppers.filter(q => q.job && q.job.lane === b).length ? a : b);
        }
        const L = J.lane, ahead = this.shoppers.filter(q => q !== p && q.job && q.job.lane === L && (q.job.ph === 'atLane' || q.job.ph === 'scan' || q.job.ph === 'pay' || (q.job.ph === 'queue' && q.job.qAt && q.job.qAt < (J.qAt || 1e9)))).length;
        if (!J.qAt) J.qAt = J.t + Math.random();
        const qz = L.entry.z - 0.4 - ahead * 1.6;
        if (!J.path || J.qz !== qz) { J.qz = qz; this.goTo(p, J, L.entry.x, qz); }
        if (this.follow(p, J, dt, sp * 0.9)) { p.wantH = 0; if (!ahead && !(this.co && this.co.L === L)) { J.ph = 'atLane'; J.path = null; J.t = 0; } }
        break;
      }
      case 'atLane': {
        // in to the belt, everything onto it, then on past the scanner to pay
        const L = J.lane;
        if (!J.path) { J.path = [[L.unload.x, L.unload.z]]; }
        if (this.follow(p, J, dt, 0.9)) {
          if (J.cart && !J.park) J.park = [L.unload.x, L.unload.z + 0.98, 0];
          p.wantH = -Math.PI / 2; p.anim.reach = Math.max(0, Math.sin(J.t * 3)) * 0.8; p.anim.reachArm = 0;
          if (J.t > 3.2) { J.ph = 'scan'; J.t = 0; p.anim.reach = 0; const Lst = J.cart || J.basket; Lst.items = []; MarketGfx.fill(Lst); }
        } else J.t = 0;
        break;
      }
      case 'scan': {
        const L = J.lane;
        if (J.t < 1.6) { const u = smooth01(J.t / 1.6), z = lerp(L.unload.z, L.pay.z, u); p.x = L.pay.x; p.z = z; p.wantH = 0; if (J.cart) J.park = [L.pay.x, z + 0.98, 0]; }
        else p.wantH = -Math.PI / 2;
        if (J.t > Math.max(4, 2 + this.count(J.cart || J.basket || { items: [] }) * 0.4)) { J.ph = 'pay'; J.t = 0; }
        break;
      }
      case 'pay': {
        const L = J.lane;
        p.wantH = -Math.PI / 2; p.anim.reach = J.t < 1.2 ? Math.sin(J.t / 1.2 * Math.PI) * 0.9 : 0; p.anim.reachArm = 1;
        if (J.t > 0.8 && !J.beeped) { J.beeped = true; if (Math.hypot(Player.x - p.x, Player.z - p.z) < 14) this.beep(L.reader.x, L.reader.z, 'card'); }
        if (J.t > 2.2) {
          const Lst = J.cart || J.basket; Lst.bags = randi(1, 3); MarketGfx.fill(Lst);
          const c = this.cashierAt(L); if (c && Math.random() < 0.5) Brain.bark(c, pick(MK_LINES.bye), 2.2);
          J.ph = 'leave'; J.park = null; J.path = null; J.lane = null; J.t = 0;
        }
        break;
      }
      case 'leave': {
        // out through the doors, the cart back to the corral, and off down the street like anyone else
        J.park = null;
        if (!J.path && !J.out) this.goTo(p, J, M.doorX + rand(-0.3, 0.3), M.vest.z1 + 3.5);
        if (!J.out && this.follow(p, J, dt, sp)) { J.out = true; J.t = 0; const C = M.corral; J.path = J.cart ? [[M.doorX + 4, (M.vest.z1 + M.corral.z) / 2], [C.x - 3.6, C.z]] : [[M.doorX + rand(-6, 6), M.z0 + MK.rowB + 3.4]]; }
        if (J.out && (this.follow(p, J, dt, sp) || J.t > 40)) {
          if (J.cart) { scene.remove(J.cart.g); J.cart = null; MarketGfx.rowCount(M, 'out', MarketGfx.rowCount(M, 'out') + 1); }
          if (J.basket) { MarketGfx.dropBasket(J.basket); J.basket = null; }
          p.job = null; p.tag = null; p.anim.pushW = 0; p.state = 'walk';
          if (p.attachToRing) p.attachToRing();
          this.shoppers.splice(this.shoppers.indexOf(p), 1);
        }
        break;
      }
    }
  },
});
// ---------- the bags: in the cart, in your hands, in the trunk ----------
Object.assign(Market, {
  carry: null,
  carryBags(items, bags) {
    if (!items || !bags) return;
    if (this.carry) { for (const [id, k] of items) { const e = this.carry.items.find(e => e[0] === id); if (e) e[1] += k; else this.carry.items.push([id, k]); } this.carry.bags += bags; }
    else this.carry = { items: items.map(e => e.slice()), bags, meshes: [] };
    for (const m of this.carry.meshes) scene.remove(m);
    this.carry.meshes = [];
    for (let k = 0; k < Math.min(4, this.carry.bags); k++) { const m = MarketGfx.bagMesh(); scene.add(m); this.carry.meshes.push(m); }
    if (Arsenal.cur !== 'fists') Arsenal.select('fists');
    HUD.hint('carry', 'Carrying the shopping. Get in a car and it goes on the back seat; at home, E at the fridge puts it away.');
  },
  dropCarry() { if (!this.carry) return; for (const m of this.carry.meshes) scene.remove(m); this.carry = null; Player.anim.bagW = 0; },
  // every frame: a bag or two in each hand, hanging from the wrists
  carrying(dt) {
    const Cy = this.carry, P = Player;
    if (!Cy) return;
    // (into a car: the bags ride on the back seat)
    if (P.vehicle) { this.toCar(P.vehicle, Cy.items, Cy.bags); this.dropCarry(); HUD.toast("The shopping's on the back seat."); return; }
    if (P.rag || P.dead || P.state === 'swim') { this.dropCarry(); return; }
    if (Arsenal.cur !== 'fists') { Arsenal.select('fists'); HUD.toast('Your hands are full.'); }
    P.anim.bagW = damp(P.anim.bagW || 0, 1, 6, dt);
    const J = P.rig.pts, wr = [[J[J_WRR * 3], J[J_WRR * 3 + 1], J[J_WRR * 3 + 2]], [J[J_WRL * 3], J[J_WRL * 3 + 1], J[J_WRL * 3 + 2]]];
    if (Acts.cur && Acts.cur.def.bagsDown) return;
    Cy.meshes.forEach((m, k) => { const w = wr[k % 2], off = Math.floor(k / 2) * 0.06; m.position.set(w[0] + Math.sin(P.h) * off, w[1] - 0.47, w[2] + Math.cos(P.h) * off); m.rotation.y = P.h + Math.PI / 2; m.visible = P.state !== 'act' || !(Acts.cur && Acts.cur.def.hideBags); });
  },
  // the basket on your arm while you shop with one
  basketPose() {
    const B = this.basket, P = Player;
    if (!B || !B.g) return;
    if (P.vehicle || P.rag || P.dead) { B.g.visible = false; return; }
    B.g.visible = true;
    const J = P.rig.pts;
    B.g.position.set(J[J_WRL * 3], J[J_WRL * 3 + 1] - 0.36, J[J_WRL * 3 + 2]); B.g.rotation.y = P.h + Math.PI / 2;
  },
  toCar(v, items, bags) {
    if (!v.groc) v.groc = { items: [], bags: 0 };
    for (const [id, k] of items) { const e = v.groc.items.find(e => e[0] === id); if (e) e[1] += k; else v.groc.items.push([id, k]); }
    v.groc.bags += bags;
  },
  // the trunk: where you stand behind a car and where the hand goes in
  trunkSpot(v) { const T = v.t; return { stand: v.local(0, -T.L / 2 - 0.7), hand: v.local(0, -T.L / 2 + 0.35), h: v.h }; },
  nearTrunk(px, pz) {
    let best = null, bd = 1.5;
    for (const v of Vehicles.list) {
      if (v.removed || v.dead || v.t.air || v.t.boat || v.t.moto || v.driver === 'npc' && v.speed > 0.5) continue;
      if (Math.abs(v.x - px) > 8 || Math.abs(v.z - pz) > 8) continue;
      const S = this.trunkSpot(v), d = Math.hypot(S.stand[0] - px, S.stand[1] - pz);
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  },
  // loading the bags in (from the cart, or out of your hands) or taking them out: one at a time, into the trunk
  trunkAct(v, dir) {
    const P = Player, S = this.trunkSpot(v), C = this.cart && (this.cart.bags || this.cart.items.length) ? this.cart : null;
    const n = dir > 0 ? (C ? (C.bags || Math.max(1, Math.ceil(this.count(C) / MKT.perBag))) : this.carry ? this.carry.bags : 0) : v.groc ? v.groc.bags : 0;
    if (!n) return false;
    const trips = Math.min(n, 4), BT = 0.95, Y = groundHeight(S.stand[0], S.stand[1]);
    const hand = [S.hand[0], Y + 0.95, S.hand[1]];
    let cartPt = null;
    if (C) { C.held = false; this.cart = null; this.loose.push(C); C.t = 0; const s = Math.sin(v.h), c = Math.cos(v.h); C.x = S.stand[0] - s * 0.4 + c * 0.95; C.z = S.stand[1] - c * 0.4 - s * 0.95; C.h = v.h + Math.PI / 2; cartPt = [C.x, Y + 0.95, C.z]; }
    const bag = MarketGfx.bagMesh(); scene.add(bag); bag.visible = false;
    let moved = 0;
    const steps = [{ label: dir > 0 ? 'Loading the bags in' : 'Taking the shopping out', dur: trips * BT + 0.4, x: S.stand[0], z: S.stand[1], h: v.h, cam: v.h + Math.PI + 0.7, pitch: 0.3,
      view: { dist: 3.2, ty: 1.0, side: 0.6, at: S.hand },
      drive: (a, dt, A) => {
        const k = Math.floor(A.t / BT), u = (A.t % BT) / BT;
        if (k < trips && u > 0.75 && moved <= k) { moved = k + 1; if (A.t > 0.1 && Audio.ctx && Audio.ready && Audio.noise) Audio.noise(Audio.ctx.currentTime, 0.12, 0.06, 'lowpass', 500, 0.7);
          if (C) { C.bags = Math.max(0, Math.round(n * (1 - moved / trips))); MarketGfx.fill(C); } }
        return 0;
      },
      ik: (rig, A) => {
        const k = Math.floor(A.t / BT), u = (A.t % BT) / BT; if (k >= trips) { bag.visible = false; return; }
        const s = Math.sin(P.h), c = Math.cos(P.h), rest = [P.x + s * 0.3 - c * 0.15, P.y + 0.9, P.z + c * 0.3 + s * 0.15];
        const from = dir > 0 ? (cartPt || rest) : hand, to = dir > 0 ? hand : rest;
        const w = u < 0.35 ? smooth01(u / 0.35) : u < 0.75 ? 1 : 1 - smooth01((u - 0.75) / 0.25);
        const carryU = u < 0.35 ? 0 : u < 0.75 ? smooth01((u - 0.35) / 0.4) : 1;
        const h0 = [lerp(from[0], to[0], carryU), lerp(from[1], to[1], carryU) + Math.sin(carryU * Math.PI) * 0.15, lerp(from[2], to[2], carryU)];
        const hp = [lerp(rest[0], h0[0], u < 0.35 ? w : 1), lerp(rest[1], h0[1], u < 0.35 ? w : 1), lerp(rest[2], h0[2], u < 0.35 ? w : 1)];
        rig.armIK(1, hp[0], hp[1], hp[2], -c * 0.6, -0.8, s * 0.6);
        bag.visible = u > 0.35 && u < 0.8; bag.position.set(hp[0], hp[1] - 0.42, hp[2]); bag.rotation.y = P.h;
      } }];
    const items = dir > 0 ? (C ? (C.bags ? (C.bagItems || []) : C.items.map(e => e.slice())) : this.carry.items) : v.groc.items;
    Acts.start({ name: dir > 0 ? 'The trunk' : 'The trunk', smooth: false, steps, hideBags: true,
      done: () => {
        scene.remove(bag);
        if (dir > 0) {
          this.toCar(v, items, n);
          if (C) { C.bags = 0; C.bagItems = []; C.paid = false; C.items = []; MarketGfx.fill(C); }
          else this.dropCarry();
          HUD.toast(`${n} bag${n > 1 ? 's' : ''} in the trunk.` + (C ? ' Leave the cart in the corral on your way.' : ''));
        } else {
          const g = v.groc; v.groc = null;
          this.carryBags(g.items, g.bags);
        }
      },
      cancel: () => { scene.remove(bag); } });
    return true;
  },
});
// ---------- at home: the fridge and the cupboards, cooking, eating ----------
// (a new home comes with some basics in: enough for a few meals)
const GROC_STARTER = { eggs: 6, bread: 10, milk: 12, cereal: 6, spaghetti: 4, sauce: 4, steak: 2, potatoes: 8, coffee: 15, cola: 6, beer: 6, apples: 6, cheese: 8, butter: 16 };
Object.assign(Market, {
  stock() {
    if (typeof Save === 'undefined' || !Save.d) return {};
    if (!Save.d.groc) Save.d.groc = { stock: Object.assign({}, GROC_STARTER) };
    return Save.d.groc.stock;
  },
  stockCount() { const S = this.stock(); let n = 0; for (const id in S) if (S[id] > 0) n++; return n; },
  // one serving of something (a choice like 'bread|wheat|sourdough' takes whichever's in)
  pickOf(spec) { const S = this.stock(); for (const id of spec.split('|')) if ((S[id] || 0) > 0) return id; return null; },
  canMake(R) { return R[2].every(sp => this.pickOf(sp)); },
  use(ids) { const S = this.stock(); for (const id of ids) { S[id] = Math.max(0, (S[id] || 0) - 1); if (!S[id]) delete S[id]; } KitchenGfx.fill(); },
  // what's in, in words: the fridge first
  stockLine() {
    const S = this.stock(), names = [];
    for (const id in S) if (S[id] > 0 && GROC[id] && GROC[id].serv > 0) names.push(GROC[id].name.toLowerCase());
    return names.length ? names.slice(0, 12).join(', ') + (names.length > 12 ? `, and ${names.length - 12} more` : '') : '';
  },
  // the kitchen's list: what you can cook from what's in, a snack, a drink
  kitchen(atFridge) {
    const S = this.stock();
    if (atFridge) { KitchenGfx.fill(); KitchenGfx.want = 1; }
    const line = this.stockLine();
    HUD.openShop('custom', {
      title: atFridge ? 'The fridge' : 'The kitchen',
      sub: () => line ? `In the fridge and the cupboards: ${line}.` : 'The fridge is empty. Harbor Fresh, in Harbor Point, is open six till eleven.',
      items: () => {
        const out = [];
        for (const R of RECIPES) if (this.canMake(R)) out.push({ id: 'r:' + R[0], name: R[1], desc: `${R[2].map(sp => GROC[this.pickOf(sp)].name.toLowerCase()).join(', ')} · ${R[3] === 'stove' ? 'on the stove' : R[3] === 'oven' ? 'in the oven' : R[3] === 'microwave' ? 'in the microwave' : 'on the counter'} · +${R[5]} health`, price: 0, btnText: 'Make it', custom: () => this.cook(R) });
        for (const [id, name, how, heal] of SNACKS) if ((S[id] || 0) > 0) out.push({ id: 's:' + id, name, desc: `+${heal} health`, price: 0, btnText: 'Eat', custom: () => this.snack(id, name, how, heal) });
        for (const [id, name, kind, heal] of DRINKS) if ((S[id] || 0) > 0 && !out.find(o => o.name === name)) out.push({ id: 'd:' + id, name, desc: `+${heal} health`, price: 0, btnText: kind === 'coffee' ? 'Make it' : 'Pour it', custom: () => this.drink(id, name, kind, heal) });
        if (!out.length) out.push({ id: 'none', name: 'Nothing to make', desc: 'Get some groceries in: Harbor Fresh, Harbor Point', price: 0, btnText: 'OK', custom: () => {} });
        return out;
      },
    });
    this.kitchenOpen = !!atFridge;
  },
  // the cooking: to the fridge for what's needed, then the stove (the pan on, sizzling), the oven, the microwave or the
  // counter; then sit down to it at the dining table
  cook(R) {
    const P = Player, FY = EST.floorY, K = KITCHEN, needs = R[2].map(sp => this.pickOf(sp));
    if (needs.some(n => !n)) return;
    this.use(needs);
    const steps = [], S = { held: [] };
    const fr = K.stand, Fx = KITCHEN.fridge;
    // 1. the fridge: the doors open, a hand in for each thing, out again
    steps.push({ label: 'Getting it out of the fridge', dur: 2.6, x: fr.x, z: fr.z, h: Math.PI, cam: 0.5, pitch: 0.3, view: { dist: 2.4, ty: 1.2, side: 0.4, at: [287.1, -192.9] },
      enter: () => { KitchenGfx.want = 1; },
      ik: (rig, A) => { const t = A.t, u = t < 0.6 ? 0 : t < 1.2 ? smooth01((t - 0.6) / 0.6) : t < 1.6 ? 1 : 1 - smooth01((t - 1.6) / 0.6); const s = Math.sin(P.h), c = Math.cos(P.h); const rest = [P.x + s * 0.25 - c * 0.18, P.y + 0.95, P.z + c * 0.25 + s * 0.18], inn = [287.25, FY + 1.18, -192.65]; rig.armIK(1, lerp(rest[0], inn[0], u), lerp(rest[1], inn[1], u), lerp(rest[2], inn[2], u), -c * 0.6, -0.8, s * 0.6);
        if (t > 1.4 && !S.got) { S.got = MarketGfx.itemMesh(needs[0]); scene.add(S.got); } if (S.got) S.got.position.set(lerp(rest[0], inn[0], u), lerp(rest[1], inn[1], u) - 0.05, lerp(rest[2], inn[2], u)); },
      leave: () => { KitchenGfx.want = 0; if (S.got) { scene.remove(S.got); S.got = null; } } });
    const how = R[3];
    if (how === 'stove') {
      const St = K.stove, pan = KitchenGfx.pan;
      steps.push({ label: 'Cooking', dur: 8, x: St.x, z: St.z, h: Math.PI, cam: 0.62, pitch: 0.34, view: { dist: 2.3, ty: 1.25, side: 0.5, at: [St.pan[0], St.pan[1]] },
        enter: () => { KitchenGfx.ringMat.opacity = 0.9; KitchenGfx.food.visible = true; KitchenGfx.food.material.color.set(R[4] === 'eggs' || R[4] === 'pancakes' ? '#e8c060' : R[4] === 'spaghetti' || R[4] === 'mac' ? '#e8c87a' : R[4] === 'salmon' ? '#f08a5a' : R[4] === 'soup' ? '#b8401a' : R[4] === 'ramen' ? '#d8b070' : R[4] === 'oatmeal' ? '#d8c8a0' : '#7a4428'); },
        drive: (a, dt, A) => { if ((S.sz = (S.sz || 0) - dt) < 0) { S.sz = 0.09; if (Audio.ctx && Audio.ready && Audio.noise) Audio.noise(Audio.ctx.currentTime, 0.12, 0.025, 'highpass', 3500, 0.6); } if (Math.random() < dt * 3 && FX.smoke) FX.smoke(St.pan[0], FY + 1.12, St.pan[1], 0.15); return 0; },
        ik: (rig, A) => {
          const t = A.t, sh = Math.sin(t * 7) * 0.02 * (Math.sin(t * 0.9) > 0 ? 1 : 0);
          const hx = St.pan[0] + 0.18, hz = St.pan[1] + 0.2, s = Math.sin(P.h), c = Math.cos(P.h);
          rig.armIK(1, hx, FY + 1.07, hz + sh, -c * 0.6, -0.8, s * 0.6);
          pan.position.set(St.pan[0] + sh * 0.5, FY + 1.014 + Math.max(0, sh) * 0.5, St.pan[1] + sh);
          const st = [St.pan[0] - 0.02 + Math.cos(t * 3) * 0.05, FY + 1.12, St.pan[1] + Math.sin(t * 3) * 0.05];
          rig.armIK(0, st[0], st[1], st[2], c * 0.6, -0.8, -s * 0.6);
        },
        leave: () => { KitchenGfx.ringMat.opacity = 0; KitchenGfx.food.visible = false; KitchenGfx.panHome(); } });
    } else if (how === 'oven') {
      const O = K.oven;
      steps.push({ label: 'In the oven', dur: 4.5, x: O.x, z: O.z, h: Math.PI, cam: 0.7, pitch: 0.3, view: { dist: 2.4, ty: 0.9, side: 0.4, at: [O.x, -192.1] },
        drive: (a, dt, A) => { a.crouch = A.t < 3.6 ? 0.7 : 0; if (A.t > 1.8 && !S.waited) { S.waited = true; Time.addHours && Time.addHours(0.25); HUD.toast('Fifteen minutes later...'); } return 0; },
        ik: (rig, A) => { const u = Math.sin(clamp(A.t / 1.6, 0, 1) * Math.PI); const s = Math.sin(P.h), c = Math.cos(P.h); rig.armIK(1, O.x + 0.1, FY + 0.8, -192.0, -c * 0.6, -0.8, s * 0.6); rig.armIK(0, O.x - 0.1, FY + 0.5 + u * 0.3, -191.95, c * 0.6, -0.8, -s * 0.6); } });
    } else if (how === 'microwave') {
      const Mi = K.micro;
      steps.push({ label: 'In the microwave', dur: 4.5, x: Mi.x, z: Mi.z, h: Math.PI, cam: 0.6, pitch: 0.3, view: { dist: 2.3, ty: 1.2, side: 0.4, at: [Mi.x, -192.7] },
        enter: () => { KitchenGfx.microLight.material.opacity = 0.85; },
        drive: (a, dt, A) => { if ((S.hm = (S.hm || 0) - dt) < 0) { S.hm = 0.25; if (Audio.ctx && Audio.ready && Audio.tone && A.t < 4) Audio.tone(Audio.ctx.currentTime, 120, 0.24, 0.012, 'sawtooth', null, 0.02); } if (A.t > 4 && !S.ding) { S.ding = true; if (Audio.ctx && Audio.ready && Audio.tone) Audio.tone(Audio.ctx.currentTime, 1975, 0.5, 0.05, 'sine', null, 0.005); } return 0; },
        ik: (rig, A) => { const u = A.t < 0.8 ? smooth01(A.t / 0.8) : A.t < 1.2 ? 1 : A.t < 3.8 ? 0 : smooth01((A.t - 3.8) / 0.5); const s = Math.sin(P.h), c = Math.cos(P.h); const rest = [P.x + s * 0.25 - c * 0.18, P.y + 0.95, P.z + c * 0.25 + s * 0.18], d = [Mi.box[1] - 0.06, EST.floorY + 1.16, Mi.box[3] + 0.04]; rig.armIK(1, lerp(rest[0], d[0], u), lerp(rest[1], d[1], u), lerp(rest[2], d[2], u), -c * 0.6, -0.8, s * 0.6); },
        leave: () => { KitchenGfx.microLight.material.opacity = 0; } });
    } else {
      const Bd = K.board;
      steps.push({ label: 'Making it', dur: 5, x: Bd.x, z: Bd.z, h: Math.PI, cam: 0.55, pitch: 0.34, view: { dist: 2.2, ty: 1.2, side: 0.4, at: [Bd.x, -192.45] },
        ik: (rig, A) => { const t = A.t, s = Math.sin(P.h), c = Math.cos(P.h), y = EST.floorY + 1.06; rig.armIK(1, Bd.x + 0.1 + Math.sin(t * 4) * 0.06, y + Math.max(0, Math.sin(t * 4)) * 0.05, -192.45, -c * 0.6, -0.8, s * 0.6); rig.armIK(0, Bd.x - 0.12, y, -192.42 + Math.sin(t * 2) * 0.03, c * 0.6, -0.8, -s * 0.6); } });
    }
    const meal = this.mealOf(R);
    Acts.start({ name: R[1], steps, smooth: false,
      done: () => {
        // (sat down at the dining table to it, if a chair's free; otherwise eaten standing at the counter)
        Game.later(0.05, () => {
          let best = null, bd = Infinity;
          for (const s2 of Seats.home()) if (s2.kind === 'dining' && Seats.free(s2)) { const dd = d2(s2.x, s2.z, P.x, P.z); if (dd < bd) { bd = dd; best = s2; } }
          if (best && !meal.handOnly) Meals.dine(best, meal, true); else Meals.standEat(meal);
        });
      },
      cancel: () => { KitchenGfx.want = 0; KitchenGfx.ringMat.opacity = 0; KitchenGfx.food.visible = false; KitchenGfx.panHome(); KitchenGfx.microLight.material.opacity = 0; } });
  },
  // the dish as Meals serves it
  mealOf(R) {
    const d = R[4], hand = { burger: 'burger', tacos: 'taco', pizza: 'pizza', burrito: 'burrito', sandwich: 'sandwich' }[d];
    const bowl = ['cereal', 'oatmeal', 'ramen', 'soup', 'mac'].includes(d);
    const S = this.stock(), drink = (S.oj > 0 && (d === 'eggs' || d === 'pancakes' || d === 'cereal')) ? 'juice' : S.cola > 0 && (hand || d === 'pizza') ? 'cola' : 'water';
    return hand ? { hand, drink, heal: R[5], text: R[6], dish: d } : { fork: true, bowl, dish: d, drink, heal: R[5], text: R[6] };
  },
  snack(id, name, how, heal) {
    this.use([id]);
    const kind = { apples: 'fruit', oranges: 'orange', bananas: 'banana', grapes: 'grapes', chips: 'chips', tortchips: 'chips', pretzels: 'chips', popcorn: 'chips', nuts: 'chips', cookies: 'cookie', crackers: 'cookie', donuts: 'donut', croissants: 'pastry', muffins: 'pastry', cake: 'slice', pie: 'slice' }[id];
    const text = `${name}.`;
    if (how === 'bowl') { const P = Player; let best = null, bd = Infinity; for (const s2 of Seats.home()) if (s2.kind === 'dining' && Seats.free(s2)) { const dd = d2(s2.x, s2.z, P.x, P.z); if (dd < bd) { bd = dd; best = s2; } } const m = { fork: true, bowl: true, dish: id === 'yogurt' ? 'yogurt' : 'icecream', heal, text }; if (best) Meals.dine(best, m, true); else Meals.standEat({ hand: 'cone', heal, text }); return; }
    Meals.standEat({ hand: kind || 'fruit', heal, text });
  },
  drink(id, name, kind, heal) {
    this.use([id]);
    const m = { drink: kind, heal, text: `${name}.` };
    if (kind === 'beer' || kind === 'wine' || kind === 'white') m.tipsy = 0.2;
    Meals.standEat(m);
  },
  // the shopping put away: the bags down by the fridge, the doors open, everything onto the shelves
  putAway() {
    const Cy = this.carry, P = Player, K = KITCHEN.stand, FY = EST.floorY;
    if (!Cy) return false;
    const items = Cy.items, trips = Math.min(6, Math.max(2, items.length)), BT = 0.9;
    const bags = Cy.meshes.slice(0, Math.min(2, Cy.meshes.length)), S = {};
    Acts.start({ name: 'The shopping', smooth: false, bagsDown: true, steps: [{ label: 'Putting it away', dur: trips * BT + 0.6, x: K.x, z: K.z, h: Math.PI, cam: 0.45, pitch: 0.32, view: { dist: 2.5, ty: 1.15, side: 0.5, at: [287.1, -192.6] },
      enter: () => { KitchenGfx.want = 1; bags.forEach((m, k) => { m.position.set(K.x + 0.35 + k * 0.3, FY, K.z + 0.25); m.rotation.y = 0.3 * k; }); for (const m of Cy.meshes.slice(2)) m.visible = false; S.k = 0; },
      drive: (a, dt, A) => { const k = Math.floor(A.t / BT), u = (A.t % BT) / BT; a.crouch = u < 0.35 ? Math.sin(u / 0.35 * Math.PI) * 0.6 : 0; if (k > S.k && k <= trips) { S.k = k; const part = {}; for (let i = 0; i < items.length * k / trips; i++) { const [id, n] = items[i]; part[id] = (part[id] || 0) + n * (GROC[id].serv || 1); } KitchenGfx.fill(Object.assign({}, this.stock(), part)); } return 0; },
      ik: (rig, A) => { const k = Math.floor(A.t / BT), u = (A.t % BT) / BT; if (k >= trips) return; const s = Math.sin(P.h), c = Math.cos(P.h); const bag = [K.x + 0.35, FY + 0.45, K.z + 0.25], sh = [287.1 + ((k % 3) - 1) * 0.4, FY + 1.05 + (k % 3) * 0.34, -192.7]; const v = u < 0.35 ? smooth01(u / 0.35) : u < 0.8 ? 1 - smooth01((u - 0.35) / 0.45) : 0; const p = [lerp(sh[0], bag[0], v), lerp(sh[1], bag[1], v), lerp(sh[2], bag[2], v)]; rig.armIK(1, p[0], p[1], p[2], -c * 0.6, -0.8, s * 0.6); } }],
      done: () => { KitchenGfx.want = 0; this.stockIn(items); const n = items.reduce((a, e) => a + e[1], 0); this.dropCarry(); HUD.toast(`Put away: ${n} thing${n > 1 ? 's' : ''}. The kitchen can cook from it now.`); },
      cancel: () => { KitchenGfx.want = 0; for (const m of Cy.meshes) m.visible = true; } });
    return true;
  },
  stockIn(items) { const S = this.stock(); for (const [id, k] of items) { const G = GROC[id]; if (!G) continue; S[id] = (S[id] || 0) + k * Math.max(1, G.serv); } KitchenGfx.fill(); Save.write && Save.write(); },
});
// ---------- every frame, what E does, and what the prompt says ----------
Object.assign(Market, {
  M: null,
  update(dt) {
    if (!City.markets.length) return;
    const P = Player, near = this.near(P.x, P.z, 160);
    this.M = near || this.M || City.markets[0];
    const M = this.M, inside = !!(near && this.inside(M, P.x, P.z));
    this.carts(dt);
    this.carrying(dt);
    this.basketPose();
    this.shopping(dt);
    this.belt(dt);
    // (the fridge shuts when you've finished looking in it)
    if (this.kitchenOpen && !HUD.shopOpen) { this.kitchenOpen = false; if (!Acts.cur) KitchenGfx.want = 0; }
    const close = !!near && Math.hypot(P.x - M.doorX, P.z - M.bldg.z1) < 120;
    this.staffUp(M, close);
    this.staffAct(M, dt);
    this.shoppersUp(M, close, dt);
    if (!close) this.seeded = false;
    // the doors lock after hours (not on you, if you're still inside)
    const shut = !this.isOpen(M) && !inside && !this.inVest(M, P.x, P.z);
    for (const D of M.doors) D.dead = !shut;
    // leaving with what you haven't paid for: the alarm at the doors, and the staff call the police
    const Ld = this.cart && this.cart.held ? this.cart : this.basket;
    const unpaid = Ld && !Ld.paid && Ld.items.length;
    if (unpaid && this.wasInside && !inside && P.z > M.vest.z1 - 0.2 && Math.abs(P.x - M.doorX) < 3 && !this.alarmed) {
      this.alarmed = true;
      Audio.alarm && Audio.alarm(M.doorX, M.vest.z1);
      const c = this.staff.find(s => s.role === 'cashier');
      if (c) Brain.bark(c.p, pick(['Hey! You didn\'t pay for that!', 'Stop! Come back here!', 'Somebody stop him!']), 2.6);
      Police.report('alarm', M.doorX, M.vest.z1, 1, 1);
    }
    if (inside) { this.wasInside = true; this.alarmed = false; this.announce(M, dt); }
    if (this.basket && !inside && !this.inVest(M, P.x, P.z) && !Acts.cur) {
      const away = Math.hypot(P.x - M.doorX, P.z - M.vest.z1);
      if (!this.basket.items.length) { MarketGfx.dropBasket(this.basket); this.basket = null; }
      else if (away > 25) { const B = this.basket; MarketGfx.dropBasket(B); this.basket = null; this.carryBags(B.items, 1); }
    }
    else if (Math.hypot(P.x - M.doorX, P.z - M.vest.z1) > 25) this.wasInside = false;
    // world light inside: for 10c_homes
    this.cam = inMarket(camera.position.x, camera.position.z) && camera.position.y < M.ceil;
    World.cool = damp(World.cool || 0, this.cam ? 1 : 0, 4, dt);
  },
  inside(M, x, z) { const I = M.inner; return x > I.x0 && x < I.x1 && z > I.z0 && z < I.z1; },
  // over the speakers now and then: the chime, and a line (the closing one at a quarter to eleven)
  paT: 40,
  announce(M, dt) {
    if (!this.isOpen(M)) return;
    const h = Time.hour;
    if (h < MK.close - 0.3) this.closingSaid = false;
    const closing = h > MK.close - 0.25 && !this.closingSaid;
    if (!closing && (this.paT -= dt) > 0) return;
    this.paT = rand(150, 280);
    if (closing) this.closingSaid = true;
    const text = closing ? MK_LINES.closing : pick(MK_LINES.pa);
    if (Audio.ctx && Audio.ready && Audio.tone) { const t = Audio.ctx.currentTime; Audio.tone(t, 784, 0.45, 0.05, 'sine', null, 0.01); Audio.tone(t + 0.38, 622, 0.6, 0.05, 'sine', null, 0.01); }
    Game.later(0.9, () => { if (typeof Voices !== 'undefined' && Voices.on() && !Voices.busy() && Voices.SS && !Voices.SS.speaking) Voices.speak(text, Voices.voiceFor(true, 'harborfresh-pa', 0.1), Voices.vol() * 0.7, 0.96); });
    HUD.toast(`Over the speakers: "${text}"`);
  },
  inVest(M, x, z) { const V = M.vest; return x > V.x0 && x < V.x1 && z > V.z0 - 0.4 && z < V.z1 + 0.2; },
  // the people in here, for Emergency.ai (state 'ems' is how a scripted person walks)
  crew(p, J, dt) { this.shopperAI(p, J, dt); },
  // where you can take a cart from: the line inside by the doors, the corral, one left about
  cartSource(M, x, z) {
    if (this.cart || this.carry) return null;
    for (const L of this.loose) { const hx = L.x - Math.sin(L.h) * 0.6, hz = L.z - Math.cos(L.h) * 0.6; if (Math.hypot(hx - x, hz - z) < 1.1) return L; }
    if (Math.hypot(M.cartRow.x - x, M.cartRow.z - z) < 1.4 && MarketGfx.rowCount(M, 'in') > 0) return 'in';
    const C = M.corral; if (Math.abs(x - (C.x - 3.1)) < 0.9 && Math.abs(z - C.z) < 1.2 && MarketGfx.rowCount(M, 'out') > 0) return 'out';
    return null;
  },
  // where a cart can go back: the end of the line inside, the corral's open end
  returnSpot(M, x, z) {
    if (Math.hypot(M.cartRow.x - x, M.cartRow.z - z) < 1.8) return 'in';
    const C = M.corral; if (Math.abs(x - (C.x - 3.1)) < 1.4 && Math.abs(z - C.z) < 1.5) return 'out';
    return null;
  },
  atFridge(x, z) { const K = KITCHEN.stand; return typeof inEstate === 'function' && Math.hypot(x - K.x, z - K.z) < 1.1 && Player.y > EST.floorY - 0.5 && Player.y < EST.floorY + 1.5; },
  // what E does here, in order (the first thing that fits)
  action(key) {
    const P = Player, M = this.M;
    if (P.vehicle || P.state !== 'foot' || Acts.cur || !M) return null;
    const open = this.isOpen(M), C = this.cart;
    // at home: the fridge
    if (this.atFridge(P.x, P.z)) return this.carry ? { text: 'Put the groceries away', fn: () => this.putAway() } : { text: 'Open the fridge', fn: () => this.kitchen(true) };
    // a trunk: bags in (from the cart, or out of your hands), or out
    const tv = this.nearTrunk(P.x, P.z);
    if (tv && ((C && C.bags) || this.carry)) return { text: `Put the bags in the trunk`, fn: () => this.trunkAct(tv, 1) };
    if (tv && C && C.items.length && !C.paid && !this.inside(M, P.x, P.z)) return { text: 'Put the shopping in the trunk', fn: () => this.trunkAct(tv, 1) };
    if (tv && tv.groc && tv.groc.bags && !C && !this.carry) return { text: `Take the shopping out of the trunk (${tv.groc.bags} bag${tv.groc.bags > 1 ? 's' : ''})`, fn: () => this.trunkAct(tv, -1) };
    if (C && C.held) {
      const L = this.laneNear(M, P.x, P.z);
      if (L && C.items.length && !C.paid) return this.lanesOpen(M).includes(L.i) ? { text: `Check out at lane ${L.n} (${fmtCents(this.total(C))})`, fn: () => this.checkout(M, L) } : { text: `Lane ${L.n} is closed`, fn: () => HUD.toast(`Lane ${L.n} is closed. Lane ${this.lanesOpen(M).map(i => i + 1).join(' or ')} is open.`) };
      const r = this.returnSpot(M, P.x, P.z);
      if (r) return { text: 'Put the cart back', fn: () => this.returnCart(C, r) };
      if (C.bags) return { text: 'Carry the bags (leave the cart)', fn: () => { const items = C.bagItems || [], n = C.bags; C.bags = 0; C.bagItems = []; C.paid = false; MarketGfx.fill(C); this.letGo(); this.carryBags(items, n); } };
      if (open && this.inside(M, P.x, P.z)) { const Z = this.zoneAt(M, P.x, P.z); if (Z) return { text: `Shop: ${Z.label}`, fn: () => this.shop(M, Z) }; }
      return null;
    }
    const src = this.cartSource(M, P.x, P.z);
    if (src) return { text: src.g ? (src.bags ? 'Push your cart' : 'Push the cart') : 'Take a cart', fn: () => this.takeCart(src) };
    if (this.basket && this.basket.items.length) { const L = this.laneNear(M, P.x, P.z); if (L) return this.lanesOpen(M).includes(L.i) ? { text: `Check out at lane ${L.n} (${fmtCents(this.total(this.basket))})`, fn: () => this.checkout(M, L) } : { text: `Lane ${L.n} is closed`, fn: () => HUD.toast(`Lane ${L.n} is closed.`) }; }
    if (open && !this.carry && this.inside(M, P.x, P.z)) { const Z = this.zoneAt(M, P.x, P.z); if (Z) return { text: `Shop: ${Z.label}${this.basket ? '' : ' (with a basket)'}`, fn: () => this.shop(M, Z) }; }
    return null;
  },
  prompt(key) {
    const a = this.action(key);
    if (a) return `${key('E')} ${a.text}${this.pushing() ? ` &nbsp; ${key('Q')} Let go of the cart` : ''}`;
    if (this.pushing() && !Acts.cur) return `${key('Q')} Let go of the cart`;
    return null;
  },
  interact() {
    const a = this.action((k) => k);
    if (!a) return false;
    a.fn();
    return true;
  },
});
