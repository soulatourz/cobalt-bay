// ============================================================
// Businesses of your own. Buy one that's already in the city (a café, a restaurant, a bar or a club off the broker's
// list, new every Monday; or the big ones: Larkspur Motor Gallery, the Gilded Tide, the Coral Crown, Orbit Bowl and
// the Meridian), or start a company from an office in Cobalt Tower. Light management, the way an owner does it:
//  - Prices: five steps, cheap to premium. The takings are customers times what they pay; the customers follow the
//    price against what people in that district expect (the well-off mind less), the place's name (its stars), the
//    upgrades, the hour and the day of the week. Too dear and they stay away and the reviews turn; too cheap and
//    you're run off your feet for nothing.
//  - Costs: the stock (a share of what's sold), the staff's wages, rent (upkeep and property tax for the big places
//    you own outright), running costs, and a manager's salary if you hire one.
//  - Upgrades (a refit, a new kitchen, tables outside, cameras...): each pays for itself, some sooner than others.
//  - A manager deals with trouble for you (not always as well as you would) and keeps the place up when you're not
//    around; without one, a week you never drop in costs you a little.
//  - The books close every Monday at nine in the morning: the weekly report, and the profit paid into your account
//    (or a loss taken out of it).
//  - Trouble and luck: a bad review, a robbery, an inspection, a walkout, a supplier's prices, a burst pipe, a famous
//    face, a private party. Each wants a decision within a day (your phone, I); leave it and it decides itself,
//    usually badly.
//  - Startups (a delivery app, a fashion label, software, a coffee chain, a games studio): they burn money until they
//    catch on; most stall, some take off, and the ones that take off get offers.
// At your own place: food and drink on the house, cars at cost, the room on the house, chips on the house once a
// day, and the staff know who you are. The phone's Business row, or E at the counter, the desk or the office.
// ============================================================
const BIZ = {
  week: 168, reportHour: 9,                       // the books close every Monday at nine in the morning
  due: 24, evRate: 0.8, evGap: 6, grace: 10,      // trouble: about once a week a place, a day to decide; never two within six hours, none in the first ten
  fee: 0.06,                                      // the broker's cut when you sell
  office: 3500, suites: [2104, 1710, 2302, 1905, 2611],   // a floor in Cobalt Tower, by the week
  chips: 1000,                                    // on the house at the Gilded Tide, once a day
  listN: 5,                                       // the broker's list: five places
  // the price steps, as a share of the going rate, by kind of business
  steps: {
    eatery: [0.8, 0.9, 1, 1.15, 1.3], dealer: [0.96, 0.98, 1, 1.03, 1.06], casino: [0.86, 0.93, 1, 1.07, 1.14],
    hotel: [0.8, 0.9, 1, 1.15, 1.3], fun: [0.8, 0.9, 1, 1.15, 1.3], startup: [0.6, 0.8, 1, 1.25, 1.5],
  },
  stepNames: ['Cheap', 'Low', 'Fair', 'High', 'Premium'],
  priceOf: { eatery: 'Menu prices', dealer: 'Sticker prices', casino: 'Table limits and odds', hotel: 'The room rate', fun: 'Ticket prices', startup: 'Pricing' },
};
// the eating and drinking signs you can buy: what the place is called after, and what it is
const BIZ_SIGN = {
  'DONUTS': ['Donuts', 'a donut shop'], 'TACOS': ['Tacos', 'a taco shop'], 'THAI FOOD': ['Thai Kitchen', 'a Thai restaurant'], 'PIZZA': ['Pizza', 'a pizzeria'],
  'BURGERS': ['Burgers', 'a burger joint'], 'NIGHTCLUB': ['', 'a nightclub'], 'CAFE': ['Café', 'a café'], 'BOBA TEA': ['Boba', 'a bubble tea shop'],
  'SPORTS BAR': ['Sports Bar', 'a sports bar'], 'JUICE BAR': ['Juice Bar', 'a juice bar'], 'BAKERY': ['Bakery', 'a bakery'], 'KOREAN BBQ': ['Korean BBQ', 'a Korean barbecue'],
  'PHO': ['Pho', 'a pho house'], 'SUSHI': ['Sushi', 'a sushi bar'], 'MEXICAN FOOD': ['Cocina', 'a Mexican restaurant'], 'DELI': ['Deli', 'a deli'],
  'PUB': ['', 'a pub'], 'CHURROS': ['Churros', 'a churro shop'], 'BURRITOS': ['Burritos', 'a burrito shop'], 'COFFEE': ['Coffee', 'a coffee shop'],
  'TAQUERIA': ['Taqueria', 'a taqueria'], 'PUPUSAS': ['Pupuseria', 'a pupuseria'], 'RAMEN': ['Ramen', 'a ramen bar'], 'BAGELS': ['Bagels', 'a bagel shop'],
  'LOUNGE': ['', 'a cocktail lounge'], 'DINER': ['Diner', 'a diner'], 'NOODLES': ['Noodle House', 'a noodle house'], 'DIM SUM': ['Dim Sum', 'a dim sum house'],
};
// an ordinary week at fair prices with a middling name (2.5 stars): customers, what each spends, the stock as a share
// of that, the staff and their weekly pay, rent (or upkeep and taxes), other running costs as a share of the takings;
// k: how much the customers mind the price; E: the price they expect. The eating and drinking places by how well-off
// the district is (hard up, getting by, money); cap: how much busier than ordinary the place can get; mgr: a
// manager's weekly pay
const BIZ_ECON = {
  cafe: { unit: 'customers', cust: [1500, 1900, 2300], spend: [6.5, 8.5, 12], c: 0.28, staff: [3, 4, 5], wage: [560, 620, 700], rent: [650, 1200, 2400], other: 0.05, k: [1.6, 1.2, 0.8], E: [0.9, 1, 1.15], cap: 1.6, mgr: 950 },
  restaurant: { unit: 'covers', cust: [950, 1200, 1500], spend: [15, 24, 42], c: 0.31, staff: [5, 7, 10], wage: [620, 700, 820], rent: [900, 1900, 4200], other: 0.05, k: [1.6, 1.2, 0.8], E: [0.9, 1, 1.15], cap: 1.6, mgr: 1250 },
  bar: { unit: 'customers', cust: [900, 1200, 1500], spend: [18, 24, 36], c: 0.25, staff: [3, 4, 6], wage: [600, 680, 780], rent: [800, 1600, 3400], other: 0.05, k: [1.5, 1.1, 0.75], E: [0.9, 1, 1.15], cap: 1.7, mgr: 1150 },
  club: { unit: 'people through the door', cust: [1400, 1900, 2600], spend: [30, 38, 55], c: 0.24, staff: [8, 10, 14], wage: [650, 720, 850], rent: [1800, 3200, 6500], other: 0.08, k: [1.4, 1.0, 0.7], E: [0.9, 1, 1.2], cap: 1.7, mgr: 1700 },
  dealer: { unit: 'cars sold', cust: 19.5, spend: 78800, c: 0.885, staff: 18, wage: 1150, rent: 20000, other: 0.025, k: 6, E: 1, cap: 1.8, mgr: 4200 },
  casino: { unit: 'visitors', cust: 9000, spend: 150, c: 0.17, staff: 240, wage: 880, rent: 95000, other: 0.08, k: 1.3, E: 1, cap: 1.8, mgr: 11000 },
  hotel: { unit: 'room nights', cust: 1456, spend: 410, c: 0.16, staff: 150, wage: 840, rent: 45000, other: 0.1, k: 1.0, E: 1.05, cap: 1.25, mgr: 7500 },
  bowling: { unit: 'bowlers', cust: 2400, spend: 24, c: 0.2, staff: 9, wage: 640, rent: 4500, other: 0.06, k: 1.2, E: 1, cap: 1.5, mgr: 1300 },
  cinema: { unit: 'tickets', cust: 4800, spend: 21, c: 0.38, staff: 14, wage: 600, rent: 7000, other: 0.05, k: 1.3, E: 1, cap: 1.5, mgr: 1300 },
};
// the big places: always for sale at the right price (q: their name, in stars, when you buy)
const BIZ_BIG = {
  dealer: { name: 'Larkspur Motor Gallery', label: 'a car dealership', ask: 4900000, q: 3.2,
    where: () => ({ x: 1415.5, z: 312 }), at: (x, z) => Dealer.at(x, z) || (x > DEALER.lot[0] && x < DEALER.lot[1] && z > DEALER.lot[2] && z < DEALER.lot[3]),
    staff: () => Dealer.staffL.find(p => !p.removed && !p.dead) },
  casino: { name: 'The Gilded Tide', label: 'a casino resort', ask: 21500000, q: 3.4,
    where: () => Casino.s ? { x: Casino.s.out.x, z: Casino.s.out.z + 4 } : null, at: () => Casino.inside(),
    staff: () => typeof ResortLife !== 'undefined' ? ResortLife.doorman() || ResortLife.cashier() : null },
  hotel: { name: 'The Coral Crown', label: 'a beach hotel, 260 rooms', ask: 9600000, q: 3.3,
    where: () => HT.places && HT.places.front ? { x: HT.places.front.x, z: HT.places.front.z + 4 } : null, at: (x, z) => inHotel(x, z),
    staff: () => { const s = Hotel.staff.find(q => (q.role === 'clerk' || q.role === 'doorman') && q.p && !q.p.removed); return s ? s.p : null; } },
  bowling: { name: 'Orbit Bowl', label: 'a bowling alley, twelve lanes', ask: 1180000, q: 3.0,
    where: () => BW.places && BW.places.front ? { x: BW.places.front.x, z: BW.places.front.z + 3 } : null, at: (x, z) => !!BW.b && inBowl(x, z),
    staff: () => { const s = Bowling.staff.find(q => q.p && !q.p.removed); return s ? s.p : null; } },
  cinema: { name: 'The Meridian', label: 'a cinema', ask: 1650000, q: 3.0,
    where: () => CN.places && CN.places.front ? { x: CN.places.front.x, z: CN.places.front.z } : null, at: (x, z) => !!CN.b && inCinema(x, z),
    staff: () => { const s = Cinema.staff.find(q => q.p && !q.p.removed); return s ? s.p : null; } },
};
// upgrades: f, the cost as a share of what the place cost (min: no less than); what they do: dem (customers), rev (the
// takings), c (the stock), cap (room for more), rep (stars), E (what people will pay), wk (a weekly cost), otherK (a
// share of the takings), and the odds of trouble (rob, insp, pipe, noise)
const BIZ_UPS = {
  eatery: [
    { id: 'refit', name: 'A refit', desc: 'New tables, lighting and paint: more people come in, and the reviews get kinder', f: 0.08, dem: 1.08, rep: 0.35, E: 0.05 },
    { id: 'kitchen', name: 'A new kitchen', only: ['restaurant', 'cafe'], desc: 'Less waste, quicker plates, room for more, and the inspectors smile', f: 0.06, c: 0.92, cap: 1.15, insp: 0.35, pipe: 0.5 },
    { id: 'bar', name: 'A new bar and taps', only: ['bar', 'club'], desc: 'Faster service, less spilt, more people served on a busy night', f: 0.06, c: 0.92, cap: 1.15, insp: 0.35, pipe: 0.5 },
    { id: 'terrace', name: 'Tables outside', only: ['cafe', 'restaurant', 'bar'], desc: 'A terrace on the sidewalk: more seats, and people see it\'s busy', f: 0.04, dem: 1.07, cap: 1.1 },
    { id: 'delivery', name: 'On the delivery apps', only: ['restaurant', 'cafe'], desc: 'Orders out of the door as well as in: about 12% more takings (the apps keep a cut)', f: 0.02, rev: 1.12, otherK: 0.025 },
    { id: 'late', name: 'A late licence', only: ['bar', 'club'], desc: 'Open later: about 10% more takings, and a little more trouble', f: 0.03, rev: 1.1, rob: 1.3, noise: 1.5 },
    { id: 'dj', name: 'A resident DJ', only: ['club'], desc: 'A name on the posters every weekend: more people, a better name (and their fee)', f: 0.02, dem: 1.15, rep: 0.2, wk: [1500, 2500, 4000] },
    { id: 'security', name: 'Cameras and an alarm', desc: 'Robberies get rare', f: 0.02, min: 6500, rob: 0.25 },
    { id: 'loyalty', name: 'Online bookings and a loyalty card', desc: 'The regulars come back more often', f: 0.015, min: 4000, dem: 1.05, rep: 0.1 },
  ],
  dealer: [
    { id: 'refit', name: 'A showroom refit', desc: 'Marble, light and a lounge with a coffee machine: people stay, and buy', f: 0.06, dem: 1.06, rep: 0.35, E: 0.01 },
    { id: 'service', name: 'A service department', desc: 'Servicing and repairs for everything you sell: steady money every week', f: 0.1, rev: 1.07 },
    { id: 'finance', name: 'A finance desk', desc: 'Car loans at the desk: more buyers say yes, and the lenders pay you a commission', f: 0.03, dem: 1.05, rev: 1.01 },
    { id: 'online', name: 'Online sales', desc: 'Every car on the website, delivered to the door', f: 0.025, dem: 1.07 },
    { id: 'security', name: 'Cameras, bollards and a night guard', desc: 'The lot stops losing cars at night (and the guard\'s pay)', f: 0.015, rob: 0.2, wk: 1800 },
  ],
  casino: [
    { id: 'slots', name: 'Two hundred more slot machines', desc: 'More floor, more play: about 10% more taken', f: 0.065, rev: 1.1 },
    { id: 'high', name: 'A high-limit room', desc: 'For the big players: more money, bigger swings', f: 0.045, rev: 1.12 },
    { id: 'lounge', name: 'A headliner lounge', desc: 'A name on the stage every weekend: more people, a better name (and their fee)', f: 0.05, dem: 1.08, rep: 0.3, wk: 25000 },
    { id: 'security', name: 'A surveillance upgrade', desc: 'Cameras on every table: cheats and robbers think twice', f: 0.03, rob: 0.25 },
    { id: 'club', name: 'A players\' club', desc: 'Points for every bet: regulars come back', f: 0.015, dem: 1.06, otherK: 0.01 },
  ],
  hotel: [
    { id: 'rooms', name: 'Refurbish the rooms', desc: 'New beds, new bathrooms: the stars go up, and so does what people will pay', f: 0.18, rep: 0.45, E: 0.12 },
    { id: 'spa', name: 'A spa', desc: 'Massage, a steam room, a pool on the roof: more spent by every guest (and its staff)', f: 0.09, rev: 1.07, wk: 6000 },
    { id: 'roof', name: 'A rooftop bar', desc: 'Sunset over the bay: guests and locals alike', f: 0.065, rev: 1.08, rep: 0.15 },
    { id: 'conf', name: 'Conference rooms', desc: 'Business travellers in the week, when the beach crowd isn\'t', f: 0.05, dem: 1.08 },
    { id: 'direct', name: 'Your own online bookings', desc: 'Fewer rooms sold through the travel sites, so less commission', f: 0.015, otherK: -0.04 },
    { id: 'security', name: 'Security and new key cards', desc: 'Fewer thefts from the rooms and the safe', f: 0.012, rob: 0.3 },
  ],
  bowling: [
    { id: 'lanes', name: 'New lanes and scoring', desc: 'Smooth lanes and big screens: a better name', f: 0.12, rep: 0.4, E: 0.05 },
    { id: 'kitchen', name: 'A proper bar and kitchen', desc: 'People stay for a meal: more spent every visit', f: 0.07, rev: 1.12, insp: 0.4 },
    { id: 'leagues', name: 'Leagues', desc: 'Teams every weeknight: the quiet nights fill up', f: 0.02, dem: 1.08 },
    { id: 'arcade', name: 'A bigger arcade', desc: 'Something for the ones who don\'t bowl', f: 0.05, rev: 1.06 },
    { id: 'security', name: 'Cameras and an alarm', desc: 'Robberies get rare', f: 0.01, min: 6500, rob: 0.25 },
  ],
  cinema: [
    { id: 'seats', name: 'Recliner seats', desc: 'Leather recliners in every row: a better name, and people will pay more', f: 0.14, rep: 0.4, E: 0.1 },
    { id: 'screen', name: 'A giant screen', desc: 'The biggest screen in the Bay: the big films sell out', f: 0.12, dem: 1.1 },
    { id: 'kitchen', name: 'A real menu', desc: 'Burgers and beers to your seat: more spent every ticket', f: 0.05, rev: 1.1, insp: 0.5 },
    { id: 'late', name: 'Late shows', desc: 'Another showing after midnight on weekends', f: 0.02, dem: 1.05 },
    { id: 'security', name: 'Cameras and an alarm', desc: 'Robberies get rare', f: 0.01, min: 6500, rob: 0.25 },
  ],
};
// startups: what you put in to start (the company's to spend), weeks to build it before it's out, where it starts and
// where it's taken off (big), how fast it grows a week (g, give or take sd), what it makes on each one (arpu) and
// what each costs (ucost), the team (Lean, Standard, Big) and their weekly pay, marketing a week, how much marketing
// helps (mk) and how much a dearer price slows it (pk), what a buyer pays (mult: times a year's takings), how often
// it has a hit, and its big moves
const BIZ_IDEAS = {
  delivery: { name: 'Bayrunner', label: 'a delivery app', what: 'a delivery app: dinner and groceries to the door in half an hour', unit: 'orders', setup: 250000, build: 2, seed: 400, big: 6000, g: 0.2, sd: 0.09, arpu: 3.4, ucost: 0.4, team: [4, 8, 16], pay: 1900, mkt: [0, 6000, 22000], mk: 1.2, pk: 0.45, mult: 4, hit: 0,
    ups: [
      { id: 'bikes', name: 'An e-bike fleet', desc: 'Your own couriers on your own bikes: each order costs less to deliver', cost: 120000, ucost: 0.4, arpu: 1.15 },
      { id: 'kitchen', name: 'A dark kitchen', desc: 'Your own kitchen cooking just for the app: more on every order', cost: 180000, arpu: 1.3 },
      { id: 'partners', name: 'The best restaurants on it', desc: 'Deals with the places everyone wants: it grows faster', cost: 60000, g: 0.03 },
    ] },
  fashion: { name: 'Kelp & Kin', label: 'a fashion label', what: 'a fashion label: swimwear and linen, made in the Bay', unit: 'pieces sold', setup: 140000, build: 3, seed: 60, big: 1500, g: 0.14, sd: 0.12, arpu: 62, ucost: 24, team: [3, 6, 10], pay: 1500, mkt: [0, 4000, 15000], mk: 1.0, pk: 0.25, mult: 2, hit: 0.1,
    ups: [
      { id: 'store', name: 'A flagship store', desc: 'A shop on the boulevard: it grows faster, and sells for more (and the rent)', cost: 150000, g: 0.025, arpu: 1.1, wk: 3000 },
      { id: 'line', name: 'Your own production line', desc: 'Making it yourself: each piece costs less', cost: 200000, ucost: 0.7 },
    ] },
  software: { name: 'Ledgerlight', label: 'a software company', what: 'software that keeps the books for small shops, by the month', unit: 'paying shops', setup: 180000, build: 4, seed: 15, big: 600, g: 0.2, sd: 0.06, arpu: 46, ucost: 3, team: [3, 6, 12], pay: 2600, mkt: [0, 5000, 18000], mk: 0.9, pk: 0.2, mult: 8, hit: 0,
    ups: [
      { id: 'ent', name: 'A plan for chains', desc: 'A dearer plan for the ones with many shops: more from every customer', cost: 80000, arpu: 1.35 },
      { id: 'sales', name: 'A sales team', desc: 'Phones and feet on the street: faster growth (and their pay)', cost: 40000, g: 0.04, wk: 9000 },
    ] },
  coffee: { name: 'Low Tide Coffee', label: 'a coffee chain', what: 'a coffee chain: one shop downtown to start, more as it grows', unit: 'cups', setup: 300000, build: 2, seed: 2400, big: 25000, g: 0.12, sd: 0.05, arpu: 4.1, ucost: 1.3, team: [6, 10, 18], pay: 900, mkt: [0, 3000, 10000], mk: 0.7, pk: 0.4, mult: 2.5, hit: 0,
    ups: [
      { id: 'shops', name: 'Two more shops', desc: 'Two more corners: twice the cups (and their rent)', cost: 250000, size: 1.9, wk: 6500 },
      { id: 'roast', name: 'Your own roastery', desc: 'Your own beans: each cup costs less, and the bags sell too', cost: 180000, ucost: 0.75, arpu: 1.08 },
    ] },
  games: { name: 'Gullwing Games', label: 'a games studio', what: 'a games studio: one game at a time, sold online', unit: 'players', setup: 200000, build: 5, seed: 2500, big: 60000, g: 0.12, sd: 0.14, arpu: 0.55, ucost: 0.05, team: [4, 8, 14], pay: 2100, mkt: [0, 5000, 20000], mk: 1.1, pk: 0.35, mult: 3, hit: 0.1,
    ups: [
      { id: 'launch', name: 'A bigger launch', desc: 'Trailers, a stand at the expo, the works: a jump in players', cost: 150000, size: 1.6 },
      { id: 'consoles', name: 'Consoles', desc: 'The game on the consoles too: more from every player', cost: 120000, arpu: 1.3 },
    ] },
};
const BIZ_TEAM = ['Lean', 'Standard', 'Big'], BIZ_TEAM_G = [-0.05, 0, 0.06];
const BIZ_MKT = ['None', 'Some', 'Heavy'], BIZ_MKT_G = [-0.04, 0.03, 0.09];
const BIZ_NAMES = {
  owner: ['Rosa', 'Marisol', 'Benny', 'Lin', 'Kofi', 'Nadia', 'Hector', 'Mina', 'Theo', 'Esme', 'Dario', 'Priya', 'Jun', 'Lupe', 'Omar', 'Greta', 'Tavi', 'Inez', 'Walt', 'Ama'],
  adj: ['Blue Door', 'Golden', 'Harbor', 'Corner', 'Lucky', 'Saltwater', 'Little', 'Copper Pot', 'Red Lantern', 'Bayside', 'Sunset', 'Two Tides', 'Driftwood', 'Northside', 'Kingfisher', 'Green Gate', 'Morning'],
  pub: ['Ship & Lantern', 'Old Harbour', 'Kestrel', 'Fiddler\'s Rest', 'Cormorant', 'Pilot House', 'Crooked Mast', 'Rusty Anchor'],
  lounge: ['Velvet', 'Blue Hour', 'Amber', 'Midnight', 'Gilded Gull', 'Low Light'],
  sports: ['Overtime', 'Full Count', 'Sudden Death', 'Penalty Box', 'Home Stretch', 'Extra Innings'],
  club: ['Club Riptide', 'Neon Reef', 'The Vault', 'Undertow', 'Pulse Room', 'Club Halcyon', 'Static', 'The Deep End'],
  fem: ['Dana', 'Priya', 'Marisol', 'Grace', 'Imogen', 'Yara', 'Lena', 'Nadia', 'Celeste', 'Hana', 'Tamsin', 'Odette'],
  male: ['Marcus', 'Elliot', 'Rafael', 'Tobias', 'Kenji', 'Desmond', 'Omar', 'Felix', 'Anton', 'Callum', 'Ibrahim', 'Joaquin'],
  last: ['Okafor', 'Reyes', 'Lindqvist', 'Moreau', 'Achebe', 'Castellano', 'Brennan', 'Haddad', 'Sato', 'Whitlock', 'Novak', 'Delacroix', 'Mbeki', 'Ferreira', 'Kowalski', 'Ashworth'],
  suppliers: ['Bayline Foodservice', 'Harbor Provisions', 'Coastal Wholesale', 'Saltmarsh Supply', 'Northridge Produce'],
  stars: ['A film star', 'A pop star', 'The Bay\'s star quarterback', 'A chef off the TV', 'A reality-TV couple', 'The heavyweight champion'],
  funds: ['Kestrel Capital', 'Harborview Partners', 'Northpoint Ventures', 'Saltmarsh Capital', 'Tidal Ventures', 'Ironbridge Growth'],
  buyers: { delivery: ['Swiftcart', 'the Halyard Group'], fashion: ['Orrin & Vale', 'Maison Arlen'], software: ['Tessellate', 'Corvane Systems'], coffee: ['Bluefin Hospitality', 'the Halyard Group'], games: ['Lanternlight Interactive', 'Pellucid Games'] },
};
const BIZ_HELLO = ['Hey, boss!', 'Boss is in!', 'Good to see you, boss.', 'Everything\'s running smooth, boss.', 'Boss! Busy one today.', 'Look who it is. Hi, boss.'];
// trouble and luck. for(B): where it can happen; w(B): how likely, against the others; setup(B): its numbers; now(B, E):
// what's already happened (on the books as it comes in); opts: the choices (t, what it is; d, what it'll do; cost, paid
// now; go, does it and says what happened; if, when it's on offer); mgr: [what a good manager picks, what a weaker one
// does] (null: yours to decide, manager or not); none: what happens when nobody decides (an option, or -1 for lapse)
const BIZ_EVENTS = {
  review: {
    for: B => B.kind !== 'startup', w: 1.2,
    title: () => 'A bad review',
    text: B => ({
      eatery: `A food writer from the Bay Ledger ate at ${B.name} and hated it: "Cold plates, a forty-minute wait, and a waiter who couldn't have cared less." It's being shared all over town.`,
      dealer: `A customer's video is going round: a salesman at ${B.name} pushing a loan she didn't want. Two hundred thousand views and counting.`,
      casino: `The top review of ${B.name} on the travel sites this week: "Tight slots, rude dealers, and an hour's wait for the valet." It's being shared.`,
      hotel: `The top review of ${B.name} this week: "Paper-thin walls, a broken air conditioner, and nobody at the desk who cared." Bookings have noticed.`,
    }[B.kind] || `A review of ${B.name} is doing the rounds: "Sticky floors, broken machines and staff glued to their phones."`),
    opts: [
      { t: 'Answer it: apologise and invite them back', d: () => 'On the house. Most people come round, and some write again', cost: B => Biz.amt(B, 250), go: B => { Biz.rep(B, -0.08); if (Math.random() < 0.5) { Biz.rep(B, 0.15); return 'They came back, and wrote a kinder follow-up.'; } return 'It took the sting out of it.'; } },
      { t: 'Fix what they complained about', d: () => 'Dearer, but the next reviews say it\'s better', cost: B => Biz.amt(B, 2200), go: B => { Biz.rep(B, -0.05); Biz.mod(B, 'rep', 0.2, 6); return 'Fixed. The next reviews say so.'; } },
      { t: 'Ignore it', d: () => 'It blows over, slowly, and costs you some regulars', go: B => { Biz.rep(B, -0.35); return 'It blew over, slowly. Some regulars stopped coming.'; } },
      { t: 'Hit back in the comments', d: () => 'A gamble: people love a fighter, or they pile on', go: B => { if (Math.random() < 0.3) { Biz.rep(B, 0.15); Biz.mod(B, 'dem', 1.15, 1); return 'People loved it. Busier than ever this week.'; } Biz.rep(B, -0.6); return 'It made it worse. Much worse.'; } },
    ],
    mgr: [0, 2], none: 2,
  },
  robbery: {
    for: B => B.kind !== 'startup', w: B => (B.kind === 'eatery' ? [1.4, 0.9, 0.6][B.w || 0] : 0.6) * Biz.upsFx(B).rob * Biz.modsFx(B).guard,
    setup: B => ({ loss: Biz.amt(B, 1300 * rand(0.6, 1.4)) }),
    now: (B, E) => Biz.books(B, E.loss),
    title: () => 'A robbery',
    text: (B, E) => ({
      eatery: `Two men with a gun walked into ${B.name} at closing time and emptied the till: ${fmtMoney(E.loss)}. Nobody was hurt; the staff are shaken.`,
      dealer: `Someone cut the fence at ${B.name} overnight and drove a car off the lot: ${fmtMoney(E.loss)} of stock.`,
      casino: `A man with a gun walked out of ${B.name} with a bag from the cage: ${fmtMoney(E.loss)}. Security never got near him.`,
      hotel: `The safe in ${B.name}'s back office was cleaned out overnight: ${fmtMoney(E.loss)}.`,
    }[B.kind] || `Someone broke into ${B.name} overnight and took the takings: ${fmtMoney(E.loss)}.`),
    opts: [
      { t: 'Put in cameras and an alarm', if: B => !B.ups.security && Biz.upList(B).some(u => u.id === 'security'), d: () => 'The next lot will think twice: robberies get rare', cost: B => Biz.upCost(B, Biz.upList(B).find(u => u.id === 'security')), go: B => { const u = Biz.upList(B).find(q => q.id === 'security'); B.ups.security = true; B.upSpent += Biz.upCost(B, u); return 'Installed. The staff feel safer.'; } },
      { t: 'A guard on nights for three months', d: B => `${fmtMoney(Biz.amt(B, 700))} a week`, go: B => { Biz.mod(B, 'wk', Biz.amt(B, 700), 12); Biz.mod(B, 'guard', 1, 12); return 'A guard on the door at night, for three months.'; } },
      { t: 'Claim on the insurance', d: () => 'Most of it back, but the premium goes up for a month', go: (B, E) => { const back = Math.round(E.loss * 0.6); Biz.books(B, -back); Biz.mod(B, 'wk', Biz.amt(B, 200), 4); return `The insurance paid ${fmtMoney(back)}; the premium's up for a month.`; } },
      { t: 'Write it off', d: () => 'Nothing more to pay, and nothing done', go: () => 'Written off.' },
    ],
    mgr: [2, 3], none: 3,
  },
  inspect: {
    for: B => B.kind !== 'startup', w: B => (B.kind === 'eatery' ? 1.1 : 0.6) * Biz.upsFx(B).insp,
    title: B => B.kind === 'eatery' ? 'A health inspection' : 'A safety inspection',
    text: B => B.kind === 'eatery' ? `The city's health inspector is at ${B.name}: the walk-in fridge is running warm and there's grease behind the fryers. It's a fail unless it's sorted today.` : `A fire safety inspector at ${B.name} found a blocked fire exit and an out-of-date sprinkler certificate. It's a fail unless it's sorted today.`,
    opts: [
      { t: 'Close for the day and put it right', d: () => 'Shut for the rest of the day, then a pass', cost: B => Biz.amt(B, 1200), go: B => { Biz.shut(B, 14, 'put right after the inspection'); Biz.rep(B, 0.05); return B.kind === 'eatery' ? 'Shut for the day, scrubbed top to bottom: passed, with an A in the window.' : 'Shut for the day, all sorted: passed.'; } },
      { t: 'Fix it while they wait', d: () => 'An emergency crew: dear, but you stay open', cost: B => Biz.amt(B, 4200), go: () => 'An emergency crew, a lot of money, and a pass.' },
      { t: 'Slip the inspector an envelope', d: () => 'Cheaper, if it works. If it doesn\'t: a fine, two days shut, and the papers', cost: B => Biz.amt(B, 900), go: B => { if (Math.random() < 0.55) return 'He pocketed it and passed you. This time.'; Biz.books(B, Biz.amt(B, 6000)); Biz.shut(B, 48, 'shut by the city'); Biz.rep(B, -0.6); return 'He was wired. A fine, two days shut, and it\'s in the Bay Ledger.'; } },
      { t: 'Argue every point', d: () => 'Free. About an even chance', go: B => { if (Math.random() < 0.45) return 'He let you off with a warning.'; Biz.books(B, Biz.amt(B, 2000)); Biz.shut(B, 36, 'failed an inspection'); Biz.rep(B, -0.25); return 'He didn\'t like being argued with: a fail, a fine, and a day and a half shut.'; } },
    ],
    mgr: [0, 3], none: -1,
    lapse: B => { Biz.books(B, Biz.amt(B, 2500)); Biz.shut(B, 48, 'failed an inspection'); Biz.rep(B, -0.35); return 'A fail, a fine, and two days shut.'; },
  },
  walkout: {
    for: () => true, w: B => (B.mgr ? 0.5 : 0.9) * (B.last && B.last.profit < 0 ? 1.8 : 1),
    title: () => 'A walkout',
    text: B => B.kind === 'startup' ? `Half the team at ${B.name} have downed tools: more money, or they walk.` : `The staff at ${B.name} have walked out over pay and hours. ${B.kind === 'eatery' ? 'Nobody\'s cooking.' : 'It\'s running on a skeleton crew.'}`,
    opts: [
      { t: 'Meet them halfway: 8% more', d: B => `About ${fmtMoney(Biz.week(B).wages * 0.08)} a week more in wages, from now on`, go: B => { B.wageK = (B.wageK || 1) * 1.08; return 'Back at work this afternoon.'; } },
      { t: 'Agency staff', if: B => B.kind !== 'startup', d: () => 'Open again by the evening, but slower and colder', cost: B => Biz.amt(B, 2200), go: B => { Biz.shut(B, 8, 'a walkout'); Biz.rep(B, -0.1); return 'Agency staff by the evening. Slower, but open.'; } },
      { t: 'Wait them out', d: B => B.kind === 'startup' ? 'Nothing gets done for a week' : 'Shut till they come back (three days, maybe)', go: B => { if (B.kind === 'startup') { Biz.mod(B, 'g', -0.15, 1); return 'A lost week. They came back.'; } Biz.shut(B, 72, 'a walkout'); Biz.rep(B, -0.2); return 'Three days shut, then they came back. Nobody\'s happy.'; } },
    ],
    mgr: [0, 1], none: 2,
  },
  supplier: {
    for: B => B.kind === 'eatery' || B.kind === 'hotel' || B.kind === 'casino', w: 0.7,
    setup: () => ({ who: pick(BIZ_NAMES.suppliers), up: pick([9, 12, 15]) }),
    title: () => 'A price rise',
    text: (B, E) => `${E.who}, ${B.name}'s main supplier, is putting its prices up ${E.up}% from Monday.`,
    opts: [
      { t: 'Accept it', d: (B, E) => `The stock costs ${E.up}% more for two months`, go: (B, E) => { Biz.mod(B, 'c', 1 + E.up / 100, 8); return `The stock costs ${E.up}% more for the next two months.`; } },
      { t: 'Find a cheaper supplier', d: () => 'Cheaper than before, but the regulars notice', go: B => { Biz.mod(B, 'c', 0.95, 8); Biz.mod(B, 'rep', -0.3, 6); return 'Cheaper. The regulars can taste the difference.'; } },
      { t: 'Negotiate', d: () => 'About an even chance of a better deal', go: B => { if (Math.random() < 0.55) { Biz.mod(B, 'c', 1.04, 8); return 'Talked them down to 4%.'; } Biz.mod(B, 'c', 1.18, 2); return 'They walked. Two weeks of buying wherever you could.'; } },
    ],
    mgr: [2, 0], none: 0,
  },
  pipe: {
    for: B => ['eatery', 'hotel', 'bowling', 'cinema'].includes(B.kind), w: B => 0.5 * Biz.upsFx(B).pipe,
    title: () => 'A burst pipe',
    text: B => `A pipe burst under ${B.name} overnight: water across the floor, and the power's off in the back.`,
    opts: [
      { t: 'An emergency plumber and electrician, tonight', d: () => 'Dear, but open again in the morning', cost: B => Biz.amt(B, 3200), go: B => { Biz.shut(B, 8, 'a burst pipe'); return 'Sorted overnight. Open in the morning.'; } },
      { t: 'Wait for the insurance\'s contractor', d: () => 'Free, but two or three days shut', go: B => { Biz.shut(B, 60, 'a burst pipe'); return 'The insurance paid for it. Two and a half days shut.'; } },
    ],
    mgr: [0, 1], none: 1,
  },
  star: {
    for: B => (B.kind === 'eatery' && B.sub !== 'cafe') || B.kind === 'hotel' || B.kind === 'casino', w: B => 0.35 + 0.3 * (B.w || 1) + 0.1 * B.rep,
    setup: () => ({ who: pick(BIZ_NAMES.stars) }),
    title: () => 'A famous face',
    text: (B, E) => `${E.who} is at ${B.name} tonight with friends, and there are photographers outside.`,
    opts: [
      { t: 'Their table on the house, and a photo for your page', d: () => 'People will want to go where they went', cost: B => Biz.amt(B, 500), go: B => { Biz.rep(B, 0.25); Biz.mod(B, 'dem', 1.2, 1); return 'The photo went everywhere. Busy all week.'; } },
      { t: 'Treat them like anyone else', d: () => 'Classy. A little goodwill', go: B => { Biz.rep(B, 0.1); return 'They had a good night, and said so.'; } },
      { t: 'Tip off the gossip sites yourself', d: () => 'Big if it works; if they notice, they won\'t like it', go: B => { if (Math.random() < 0.5) { Biz.rep(B, 0.3); Biz.mod(B, 'dem', 1.25, 1); return 'Front page of every gossip site. Queues all week.'; } Biz.rep(B, -0.2); return 'They noticed, and said so. Not a good look.'; } },
    ],
    mgr: [0, 1], none: 1,
  },
  booking: {
    for: B => (B.kind === 'eatery' && B.sub !== 'cafe') || B.kind === 'bowling' || B.kind === 'hotel', w: 0.6,
    setup: B => ({ fee: Biz.amt(B, B.kind === 'hotel' ? 9000 : 2600) }),
    title: B => B.kind === 'hotel' ? 'A convention' : 'A private party',
    text: (B, E) => B.kind === 'hotel' ? `A medical convention wants 120 rooms at ${B.name} for four nights at their group rate: ${fmtMoney(E.fee)} on top of an ordinary week.` : `A company wants all of ${B.name} on Saturday night for their party: ${fmtMoney(E.fee)} up front.`,
    opts: [
      { t: 'Take it', d: () => 'The money, and some regulars turned away', go: (B, E) => { Biz.books(B, -E.fee); Biz.rep(B, -0.05); return `${fmtMoney(E.fee)} on the books. Some regulars were turned away.`; } },
      { t: 'Take it, but ask 30% more', d: () => 'More money, if they don\'t go elsewhere', go: (B, E) => { if (Math.random() < 0.6) { const f = Math.round(E.fee * 1.3); Biz.books(B, -f); return `They paid it: ${fmtMoney(f)}.`; } return 'They went elsewhere.'; } },
      { t: 'Turn it down', d: () => 'The regulars come first', go: () => 'Turned down. The regulars never knew.' },
    ],
    mgr: [0, 0], none: -1, lapse: () => 'Nobody got back to them; they went elsewhere.',
  },
  noise: {
    for: B => B.kind === 'eatery' && (B.sub === 'bar' || B.sub === 'club'), w: B => 0.6 * Biz.upsFx(B).noise,
    title: () => 'Noise complaints',
    text: B => `The neighbours have complained to the city about the noise from ${B.name}. There's talk of a licence hearing.`,
    opts: [
      { t: 'Soundproofing', d: () => 'Done properly, once', cost: B => Biz.amt(B, 5500), go: B => { B.ups.quiet = true; return 'Soundproofed. The neighbours can sleep.'; } },
      { t: 'Close an hour earlier for a month', d: () => 'About 7% less taken for four weeks', go: B => { Biz.mod(B, 'rev', 0.93, 4); return 'An hour earlier for a month. The neighbours calmed down.'; } },
      { t: 'Ignore it', d: () => 'Maybe it goes away', go: B => { if (Math.random() < 0.5) return 'It went away.'; Biz.books(B, Biz.amt(B, 3000)); Biz.shut(B, 48, 'a licence hearing'); return 'The licence hearing went against you: a fine, and two nights shut.'; } },
    ],
    mgr: [1, 1], none: 2,
  },
  fleet: {
    for: B => B.kind === 'dealer', w: 1,
    setup: B => ({ fee: Biz.amt(B, 30000) }),
    title: () => 'A fleet deal',
    text: (B, E) => `A rental company wants 14 of your everyday cars at 6% under list: ${fmtMoney(E.fee)} of profit in one go, but the lot's half empty for a week.`,
    opts: [
      { t: 'Take the deal', d: () => 'The money now; fewer cars to sell this week', go: (B, E) => { Biz.books(B, -E.fee); Biz.mod(B, 'dem', 0.85, 1); return `${fmtMoney(E.fee)} on the books.`; } },
      { t: 'Counter at 3% under', d: () => 'Half as much again, if they bite', go: (B, E) => { if (Math.random() < 0.5) { const f = Math.round(E.fee * 1.5); Biz.books(B, -f); Biz.mod(B, 'dem', 0.85, 1); return `They bit: ${fmtMoney(f)}.`; } return 'They bought elsewhere.'; } },
      { t: 'Pass', d: () => 'Keep the lot full', go: () => 'Passed.' },
    ],
    mgr: [0, 0], none: -1, lapse: () => 'Nobody called them back; they bought elsewhere.',
  },
  roller: {
    for: B => B.kind === 'casino', w: 1.2,
    setup: B => ({ won: Biz.amt(B, 9000) }),
    now: (B, E) => Biz.books(B, E.won),
    title: () => 'A high roller',
    text: (B, E) => `A high roller has won ${fmtMoney(E.won)} at ${B.name}'s blackjack tables tonight, and wants the limits raised.`,
    opts: [
      { t: 'Raise the limits', d: () => 'The odds are the house\'s over a night; over one hand, anything goes', go: (B, E) => { if (Math.random() < 0.58) { Biz.books(B, -E.won * 2); return `The house always wins: he lost it all back, and ${fmtMoney(E.won)} more.`; } Biz.books(B, E.won); return `He kept winning: another ${fmtMoney(E.won)}.`; } },
      { t: 'A suite on the house, and slow things down', d: () => 'He keeps what he\'s won, and comes back', cost: B => Biz.amt(B, 500), go: B => { Biz.rep(B, 0.1); return 'He loved the suite. He\'ll be back, with friends.'; } },
      { t: 'Ask him to leave', d: () => 'Safe, but people talk', go: B => { Biz.rep(B, -0.1); return 'He left, loudly.'; } },
    ],
    mgr: [1, 2], none: 1,
  },
  invest: {
    for: B => B.kind === 'startup' && B.su.stage !== 'build', w: B => Biz.suG(B) > 0.06 ? 0.9 : 0.3,
    setup: B => { const v = Math.max(Biz.suVal(B), 600000), pct = randi(10, 20); return { amt: bizNice(v * pct / 100 * rand(0.8, 1.05)), pct, who: pick(BIZ_NAMES.funds) }; },
    title: () => 'An investor wants in',
    text: (B, E) => `${E.who} wants to put ${fmtMoney(E.amt)} into ${B.name} for ${E.pct}% of the company. The money would go in the company's account.`,
    opts: [
      { t: 'Take the money', d: (B, E) => `${fmtMoney(E.amt)} for the company; you'd own ${Math.round(B.su.stake * (100 - E.pct))}%`, go: (B, E) => { B.su.cash += E.amt; B.su.stake *= 1 - E.pct / 100; return `${fmtMoney(E.amt)} in. ${E.who} owns ${E.pct}%.`; } },
      { t: 'Ask for more', d: () => 'They might go up by half; they might walk', go: (B, E) => { if (Math.random() < 0.45) { const a = bizNice(E.amt * 1.4); B.su.cash += a; B.su.stake *= 1 - E.pct / 100; return `They went up: ${fmtMoney(a)} for ${E.pct}%.`; } return 'They walked.'; } },
      { t: 'No thanks', d: () => 'Keep it all yours', go: () => 'You keep it all.' },
    ],
    mgr: null, none: -1, due: 48, lapse: () => 'Nobody got back to them; they moved on.',
  },
  acquire: {
    for: B => B.kind === 'startup', w: 0,
    setup: B => ({ amt: bizNice(Math.max(Biz.suVal(B), B.su.put * 1.2) * rand(0.85, 1.3)), who: pick(BIZ_NAMES.buyers[B.su.idea] || BIZ_NAMES.funds) }),
    title: () => 'An offer for the company',
    text: (B, E) => `${E.who} wants to buy ${B.name} outright: ${fmtMoney(E.amt)} for the whole company. Your share would be ${fmtMoney(E.amt * B.su.stake)}.`,
    opts: [
      { t: 'Sell', d: (B, E) => `${fmtMoney(E.amt * B.su.stake)} to you`, go: (B, E) => Biz.sellSU(B, E.amt, E.who) },
      { t: 'Hold out for more', d: () => 'They may come back higher. Or not at all', go: (B, E) => { if (Math.random() < 0.5) { B.su.retry = { at: Biz.now() + rand(48, 120), amt: bizNice(E.amt * rand(1.15, 1.4)), who: E.who }; return 'They said they\'d think about it.'; } return 'They walked.'; } },
      { t: 'Not for sale', d: () => 'Keep building it', go: () => 'Not for sale.' },
    ],
    mgr: null, none: -1, due: 48, lapse: () => 'Nobody got back to them; the offer lapsed.',
  },
  poach: {
    for: B => B.kind === 'startup', w: 0.6,
    setup: B => ({ role: pick(['engineer', 'designer', 'salesperson']), bonus: Biz.amt(B, 9000) }),
    title: () => 'Someone\'s being poached',
    text: (B, E) => `${B.name}'s best ${E.role} has an offer from a bigger company, and wants to know what you'll do.`,
    opts: [
      { t: 'A retention bonus', d: () => 'They stay', cost: (B, E) => E.bonus, go: () => 'They stayed.' },
      { t: 'A promotion, and more pay', d: () => 'A little more in wages every week; they\'re fired up', go: B => { B.wageK = (B.wageK || 1) * 1.05; Biz.mod(B, 'g', 0.02, 4); return 'Promoted. They\'re fired up.'; } },
      { t: 'Let them go', d: () => 'Growth suffers for a month', go: B => { Biz.mod(B, 'g', -0.06, 4); return 'They left. It shows.'; } },
    ],
    mgr: [1, 2], none: 2,
  },
  rival: {
    for: B => B.kind === 'startup' && B.su.stage !== 'build', w: 0.6,
    setup: B => ({ cost: Biz.amt(B, 12000) }),
    title: () => 'A rival',
    text: B => `A well-funded rival has just launched against ${B.name}, and it's cheaper.`,
    opts: [
      { t: 'Match their prices', d: () => 'The takings 15% down for six weeks; growth holds', go: B => { Biz.mod(B, 'rev', 0.85, 6); return 'Prices matched. The customers stayed.'; } },
      { t: 'Out-market them', d: () => 'A big campaign: faster growth for three weeks', cost: (B, E) => E.cost, go: B => { Biz.mod(B, 'g', 0.05, 3); return 'Your ads are everywhere. Theirs aren\'t.'; } },
      { t: 'Ignore them', d: () => 'Growth slows for a month', go: B => { Biz.mod(B, 'g', -0.08, 4); return 'They took a bite out of you.'; } },
    ],
    mgr: [1, 0], none: 2,
  },
  press: {
    for: B => B.kind === 'startup' && B.su.stage !== 'build', w: 0.5,
    setup: B => ({ cost: Biz.amt(B, 6000) }),
    title: () => 'A feature in the press',
    text: B => `A big ${B.su.idea === 'fashion' ? 'fashion magazine' : B.su.idea === 'coffee' ? 'food site' : 'tech site'} wants to write about ${B.name}.`,
    opts: [
      { t: 'Do the interview', d: () => 'A week of fast growth', go: B => { Biz.mod(B, 'g', 0.1, 1); return 'Out today. They\'re pouring in.'; } },
      { t: 'A PR firm, and the works', d: () => 'A bigger splash', cost: (B, E) => E.cost, go: B => { Biz.mod(B, 'g', 0.18, 1); return 'Everywhere at once. A great week.'; } },
      { t: 'Not now', d: () => 'Heads down', go: () => 'Heads down.' },
    ],
    mgr: [0, 0], none: 2,
  },
  hit: {
    for: B => B.kind === 'startup' && B.su.stage !== 'build' && BIZ_IDEAS[B.su.idea].hit > 0, w: B => BIZ_IDEAS[B.su.idea].hit * 10 * (1 + B.su.mkt * 0.4),
    setup: B => ({ cost: Biz.amt(B, 15000) }),
    title: () => 'A hit',
    text: B => B.su.idea === 'games' ? `A streamer with millions of followers played ${B.name}'s game for six hours straight. It's flying.` : `A swimsuit from ${B.name} is all over social media: everyone wants one, and they're selling out.`,
    opts: [
      { t: B => B.su.idea === 'games' ? 'More servers, and a sale while it\'s hot' : 'A rush order: as many as the factory can make', d: () => 'Make the most of it', cost: (B, E) => E.cost, go: B => { B.su.size *= 3; return 'You made the most of it: three times the business.'; } },
      { t: 'Ride it as it comes', d: () => 'Free; still a big week', go: B => { B.su.size *= 1.8; return 'A big week, and it stuck.'; } },
    ],
    mgr: [0, 1], none: 1,
  },
  outage: {
    for: B => B.kind === 'startup' && B.su.stage !== 'build', w: 0.5,
    setup: B => ({ cost: Biz.amt(B, 5000) }),
    title: () => 'Something broke',
    text: B => `${B.name}: ${{ delivery: 'the app went down on Friday night, the busiest night of the week', fashion: 'a whole batch came back from the factory with bad stitching', software: 'a bug sent the wrong invoices to a hundred customers', coffee: 'a bad batch of beans: every cup tastes burnt', games: 'the new update broke everyone\'s saved games' }[B.su.idea]}.`,
    opts: [
      { t: 'Refunds and an apology', d: () => 'It costs, but they stay', cost: (B, E) => E.cost, go: () => 'Refunded, apologised. Most of them stayed.' },
      { t: 'Fix it quietly', d: () => 'Free, but some customers leave', go: B => { B.su.size *= 0.9; Biz.mod(B, 'g', -0.04, 2); return 'Fixed. Some of them left anyway.'; } },
    ],
    mgr: [0, 1], none: 1,
  },
  struggle: {
    for: B => B.kind === 'startup', w: 0,
    title: () => 'It isn\'t catching on',
    text: B => `${B.name} isn't catching on: ${bizN(B.su.size)} ${BIZ_IDEAS[B.su.idea].unit} a week after ${B.su.weeks} weeks, and the money's going out faster than it comes in. Leave it and it folds.`,
    opts: [
      { t: 'Pivot: rework the idea', d: () => 'Back to the drawing board, with what you\'ve learned', cost: B => Biz.amt(B, 15000), go: B => { const U = B.su; U.mom = 0.1; U.size *= 0.7; U.hist = []; U.weeks = U.build + 1; return 'Back to the drawing board. The new version looks promising.'; } },
      { t: 'Cut the team to the bone', d: () => 'Burn less while you work out what\'s next', go: B => { const U = B.su; U.team = 0; U.mkt = 0; U.hist = []; U.weeks = Math.max(U.build, U.weeks - 3); return 'Down to a skeleton crew.'; } },
      { t: 'Shut it down', d: B => `You get back your share of what's left in its account (${fmtMoney(Math.max(0, B.su.cash) * B.su.stake)})`, go: B => Biz.fold(B, 'shut down') },
    ],
    mgr: null, none: 2, due: 72,
  },
};
// round to a figure a person would say
const bizNice = n => { const a = Math.abs(n), s = a >= 1e6 ? 50000 : a >= 1e5 ? 5000 : a >= 1e4 ? 500 : a >= 1000 ? 50 : 10; return Math.round(n / s) * s; };
const bizGauss = () => { let u = 0, v = 0; while (u === 0) u = Math.random(); while (v === 0) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const bizN = x => Math.round(x).toLocaleString('en-US');
const bizSgn = x => (x < -0.5 ? '-' : '+') + fmtMoney(Math.abs(x));
const bizCap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const Biz = {
  _shops: new Map(), _norm: new Map(), view: 'main', bview: 'list', cur: null, tT: 0, here: null, hereT: 0, greeted: false, built: false, quiet: false,
  init() { this.S(); },
  reset() { this._shops.clear(); this.cur = null; this.here = null; this.view = 'main'; },
  now() { return (Save.d.day || 0) * 24 + Time.hour; },
  when(h) { const d = Math.floor(h / 24), today = Save.d.day || 0; return `${d === today ? 'today' : d === today + 1 ? 'tomorrow' : Time.weekday(d)} at ${Dating.hhmm(h % 24)}`; },
  // the next Monday at nine after h
  nextReport(h) {
    const d = Math.floor(h / 24), wd = ((d % 7) + 7) % 7;
    let t = (d - wd) * 24 + BIZ.reportHour;
    while (t <= h) t += BIZ.week;
    return t;
  },
  // ---------- the save: Save.d.biz (an older save gets an empty one) ----------
  S() {
    const d = Save.d;
    if (this._d === d && this._S && d.biz === this._S) return this._S;
    let S = d.biz;
    if (!S || typeof S !== 'object') S = d.biz = {};
    if (!Array.isArray(S.owned)) S.owned = [];
    S.owned = S.owned.filter(B => B && typeof B === 'object' && B.kind && (B.kind !== 'startup' || (B.su && BIZ_IDEAS[B.su.idea])));
    if (typeof S.seq !== 'number') S.seq = 1 + S.owned.reduce((m, B) => Math.max(m, B.id || 0), 0);
    const now = this.now();
    if (typeof S.at !== 'number' || S.at > now + 0.01) S.at = now;
    if (typeof S.next !== 'number' || S.next < S.at - BIZ.week) S.next = this.nextReport(S.at);
    if (!S.stats) S.stats = { profit: 0, weeks: 0, bought: 0, sold: 0, started: 0 };
    if (typeof S.evAt !== 'number') S.evAt = -1e9;
    if (S.list && !Array.isArray(S.list.items)) S.list = null;
    for (const B of S.owned) this.fixB(B);
    this._d = d; this._S = S;
    return S;
  },
  ledger() { return { cust: 0, rev: 0, stock: 0, wages: 0, rent: 0, mgr: 0, other: 0, extra: 0, open: 0 }; },
  fixB(B) {
    const L = this.ledger();
    if (!B.wk || typeof B.wk !== 'object') B.wk = L;
    for (const k in L) if (typeof B.wk[k] !== 'number') B.wk[k] = 0;
    if (!B.ups || typeof B.ups !== 'object') B.ups = {};
    if (!Array.isArray(B.mods)) B.mods = [];
    if (!Array.isArray(B.log)) B.log = [];
    if (!Array.isArray(B.notes)) B.notes = [];
    if (typeof B.rep !== 'number') B.rep = 2.5;
    if (typeof B.q !== 'number') B.q = B.rep;
    if (typeof B.step !== 'number' || B.step < 0 || B.step > 4) B.step = 2;
    if (!B.luck) B.luck = 1;
    if (!B.upSpent) B.upSpent = 0;
    if (!B.base) B.base = B.paid || 0;
    if (typeof B.since !== 'number') B.since = this.now();
    if (B.su) {
      const U = B.su;
      for (const [k, v] of [['cash', 0], ['stake', 1], ['put', 0], ['size', 0], ['team', 1], ['mkt', 1], ['mom', 0], ['weeks', 0], ['build', 2]]) if (typeof U[k] !== 'number') U[k] = v;
      if (!Array.isArray(U.hist)) U.hist = [];
      if (!U.stage) U.stage = 'build';
    }
  },
  // ---------- what you own ----------
  owned() { return this.S().owned; },
  ofKind(kind) { return this.S().owned.find(B => B.kind === kind) || null; },
  owns(kind) { return !!this.ofKind(kind); },
  mySU() { return this.S().owned.filter(B => B.kind === 'startup'); },
  shopKey(s) { return `shop:${s.name}:${Math.round(s.door.x)}:${Math.round(s.door.z)}`; },
  ownedKey(key) { return this.S().owned.some(B => B.key === key); },
  // the room a café or bar of yours is (found again by its sign and its door, should the city's numbering move)
  shopOf(B) {
    if (B.kind !== 'eatery') return null;
    const c = this._shops.get(B.id);
    if (c && Shops.list[c.id] === c && c.name === B.sign && d2(c.door.x, c.door.z, B.x, B.z) < 30 * 30) return c;
    let s = Shops.list[B.sid];
    if (!(s && s.name === B.sign && d2(s.door.x, s.door.z, B.x, B.z) < 4 * 4)) {
      s = null; let bd = 30 * 30;
      for (const q of Shops.list) if (q.name === B.sign) { const dd = d2(q.door.x, q.door.z, B.x, B.z); if (dd < bd) { bd = dd; s = q; } }
    }
    if (s) this._shops.set(B.id, s);
    return s;
  },
  ofShop(shop) { if (!shop) return null; return this.S().owned.find(B => B.kind === 'eatery' && this.shopOf(B) === shop) || null; },
  // a shop's room is yours (eat and drink there on the house)
  mine(shop) { return !!this.ofShop(shop); },
  fam(B) { return B.kind === 'eatery' ? 'eatery' : B.kind === 'bowling' || B.kind === 'cinema' ? 'fun' : B.kind; },
  unit(B) { return B.kind === 'startup' ? BIZ_IDEAS[B.su.idea].unit : BIZ_ECON[B.kind === 'eatery' ? B.sub : B.kind].unit; },
  where(B) {
    if (B.kind === 'eatery') { const s = this.shopOf(B); return s ? { x: s.out.x, z: s.out.z } : { x: B.x, z: B.z }; }
    if (B.kind === 'startup') return this.office();
    const G = BIZ_BIG[B.kind]; return (G && G.where()) || { x: B.x, z: B.z };
  },
  // the way into the offices: the middle of Cobalt Tower's south front
  office() { const T = City.places.tower; return T ? { x: T.x, z: T.z + 20.4, h: Math.PI } : null; },
  // ---------- the money: an ordinary week at the current settings ----------
  econ(B) {
    const X = BIZ_ECON[B.kind === 'eatery' ? B.sub : B.kind], w = clamp(B.w || 0, 0, 2), v = a => Array.isArray(a) ? a[w] : a;
    return { unit: X.unit, cust: v(X.cust), spend: v(X.spend), c: X.c, staff: v(X.staff), wage: v(X.wage), rent: v(X.rent), other: X.other, k: v(X.k), E: v(X.E), cap: X.cap || 1.6, mgr: X.mgr * (B.kind === 'eatery' ? [0.85, 1, 1.25][w] : 1) };
  },
  upList(B) {
    if (B.kind === 'startup') return BIZ_IDEAS[B.su.idea].ups;
    if (B.kind === 'eatery') return BIZ_UPS.eatery.filter(u => !u.only || u.only.includes(B.sub));
    return BIZ_UPS[B.kind] || [];
  },
  upCost(B, u) { if (!u) return 0; return u.cost || bizNice(Math.max(u.min || 0, (B.base || B.paid || 0) * u.f)); },
  upsFx(B) {
    const o = { dem: 1, rev: 1, c: 1, cap: 1, rep: 0, E: 0, wk: 0, otherK: 0, rob: 1, insp: 1, pipe: 1, noise: B.ups && B.ups.quiet ? 0.1 : 1 };
    if (B.kind === 'startup') return o;
    const w = clamp(B.w || 0, 0, 2);
    for (const u of this.upList(B)) {
      if (!B.ups[u.id]) continue;
      for (const k of ['dem', 'rev', 'c', 'cap', 'rob', 'insp', 'pipe', 'noise']) if (u[k] !== undefined) o[k] *= u[k];
      if (u.rep) o.rep += u.rep; if (u.E) o.E += u.E; if (u.otherK) o.otherK += u.otherK;
      if (u.wk) o.wk += Array.isArray(u.wk) ? u.wk[w] : u.wk;
    }
    return o;
  },
  // a startup's big moves
  suFx(B) {
    const o = { arpu: 1, ucost: 1, g: 0, wk: 0, size: 1 };
    for (const u of this.upList(B)) if (B.ups[u.id]) { if (u.arpu) o.arpu *= u.arpu; if (u.ucost) o.ucost *= u.ucost; if (u.g) o.g += u.g; if (u.wk) o.wk += u.wk; if (u.size) o.size *= u.size; }
    return o;
  },
  // what's been happening, for a while (k: dem, rev, c, wage multiply; rep, g, wk add; guard: a guard on nights)
  modsFx(B) {
    const o = { dem: 1, rev: 1, c: 1, wage: 1, rep: 0, wk: 0, g: 0, guard: 1 }, now = this.now();
    for (const m of B.mods) {
      if (m.until && m.until <= now) continue;
      if (m.k === 'rep' || m.k === 'g' || m.k === 'wk') o[m.k] += m.x;
      else if (m.k === 'guard') o.guard *= 0.1;
      else if (o[m.k] !== undefined) o[m.k] *= m.x;
    }
    return o;
  },
  // nobody in charge, and you haven't been in all week: things slip
  away(B) { return !B.mgr && B.kind !== 'startup' && this.now() - Math.max(B.visit || 0, B.since || 0) > BIZ.week; },
  // the week's figures (o.step: at another price; o.rep: with another name; o.luck: false for an ordinary week)
  week(B, o = {}) {
    if (B.kind === 'startup') return this.suWeek(B, o);
    const X = this.econ(B), U = this.upsFx(B), M = this.modsFx(B);
    const st = o.step !== undefined ? o.step : B.step, m = BIZ.steps[this.fam(B)][st];
    const E = X.E + U.E, dem = clamp(1 - X.k * (m - E), 0.12, 1.45);
    const rep = o.rep !== undefined ? o.rep : B.rep, repK = 0.6 + 0.16 * rep;
    const mgrK = B.mgr ? 1 + 0.04 * B.mgr.skill : this.away(B) ? 0.94 : 1;
    const capN = X.cust * X.cap * U.cap;
    const cust = Math.min(capN, X.cust * dem * repK * U.dem * M.dem * mgrK * (o.luck === false ? 1 : B.luck || 1));
    const rev = cust * X.spend * m * U.rev * M.rev;
    const stock = cust * X.spend * X.c * U.c * M.c;
    const wages = X.staff * X.wage * (B.wageK || 1) * M.wage;
    const mgr = B.mgr ? B.mgr.wage : 0;
    const otherV = rev * Math.max(0, X.other + U.otherK), fixed = U.wk + M.wk;
    return { cust, rev, stock, wages, rent: X.rent, mgr, otherV, fixed, other: otherV + fixed, profit: rev - stock - wages - X.rent - mgr - otherV - fixed, m, E, full: cust >= capN - 1e-6 };
  },
  // where the place's name is heading: what it is, its upgrades, a good manager, and value for money (dearer than
  // people expect costs you stars; a bargain earns them)
  repTarget(B, W) {
    const U = this.upsFx(B), M = this.modsFx(B), val = clamp((W.E - W.m) * 3, -1.5, 0.75);
    const shut = B.shut && this.now() < B.shut.until ? -0.6 : 0;
    return clamp(B.q + U.rep + M.rep + (B.mgr ? 0.3 * B.mgr.skill : 0) + val + shut, 0.5, 5);
  },
  // ---------- the hours: when it's open, when it's busy ----------
  openAt(B, h) {
    if (B.kind === 'eatery') return shopOpenAt(B.idx, h);
    if (B.kind === 'dealer') return h >= DEALER.hours[0] && h < DEALER.hours[1];
    if (B.kind === 'bowling') return Bowling.isOpen(h);
    if (B.kind === 'cinema') return CN.seats.length ? Cinema.isOpen(h) : h >= 11 || h < 2.5;
    return true;
  },
  curve(B, h) {
    // (the small hours count as the night before: a bowling alley at one in the morning is still busy)
    const k = B.kind === 'eatery' ? B.sub : B.kind, hh = h < 5 ? h + 24 : h, g = (c, w) => Math.exp(-((hh - c) * (hh - c)) / (2 * w * w));
    if (k === 'restaurant' || k === 'cafe' || k === 'bar' || k === 'club' || k === 'casino') return shopBusyness(k, h);
    if (k === 'dealer') return 0.6 + 0.4 * g(14, 3);
    if (k === 'bowling') return 0.3 + 0.9 * g(21, 2.2) + 0.3 * g(15, 2);
    if (k === 'cinema') return 0.3 + 0.9 * g(20.5, 2);
    return 1;
  },
  dayK(B, d) {
    const k = B.kind === 'eatery' ? B.sub : B.kind;
    return ({
      club: [0.35, 0.4, 0.6, 0.9, 1.8, 2.0, 0.7], bar: [0.7, 0.75, 0.85, 1.0, 1.45, 1.5, 0.9], restaurant: [0.85, 0.85, 0.9, 1.0, 1.2, 1.3, 1.1],
      cafe: [1, 1, 1, 1, 1.05, 1.15, 1.05], dealer: [0.8, 0.85, 0.9, 1.0, 1.1, 1.5, 0.6], casino: [0.75, 0.75, 0.8, 0.95, 1.4, 1.6, 1.0],
      hotel: [0.85, 0.9, 0.95, 1.0, 1.2, 1.25, 0.95], bowling: [0.7, 0.8, 0.85, 0.95, 1.4, 1.6, 1.2], cinema: [0.7, 0.8, 0.85, 0.95, 1.4, 1.6, 1.2],
    }[k] || [1, 1, 1, 1, 1, 1, 1])[d];
  },
  // the whole week's business, hour by hour, so each open hour gets its share of it
  norm(B) {
    const key = B.kind + ':' + (B.sub || '') + ':' + (B.idx || 0);
    let n = this._norm.get(key);
    if (n) return n;
    n = 0;
    for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) if (this.openAt(B, h + 0.5)) n += this.curve(B, h + 0.5) * this.dayK(B, d);
    n = n || 1;
    this._norm.set(key, n);
    return n;
  },
  // ---------- the clock: the books run hour by hour; the week closes Monday at nine ----------
  run(S, now) {
    if (now < S.at) { S.at = now; return; }
    // (nothing to run: the clock just moves on, and there's no report to give)
    if (!S.owned.length) { S.at = now; while (S.next <= now) S.next += BIZ.week; return; }
    if (now - S.at > BIZ.week * 4) S.at = now - BIZ.week * 4;
    if (S.next < S.at - BIZ.week) S.next = this.nextReport(S.at);
    for (let n = 0; n < 1200; n++) {
      if (S.at >= S.next - 1e-6) { this.report(S); S.next += BIZ.week; continue; }
      if (S.at >= now - 1e-9) break;
      const t1 = Math.min(now, Math.floor(S.at + 1e-6) + 1, S.next);
      for (const B of S.owned.slice()) this.accrue(B, S.at, t1);
      this.roll(S, S.at, t1);
      S.at = t1;
    }
  },
  accrue(B, t0, t1) {
    const dt = t1 - t0;
    if (dt <= 0) return;
    if (B.shut && t0 >= B.shut.until) { B.shut = null; this.note(B, 'Open again'); }
    if (B.kind === 'startup') { this.suAccrue(B, t0, t1); return; }
    const W = this.week(B), L = B.wk, hod = ((Math.floor(t0) % 24) + 24) % 24 + 0.5, wd = ((Math.floor(t0 / 24) % 7) + 7) % 7;
    const open = this.openAt(B, hod) && !(B.shut && t0 < B.shut.until);
    const share = open ? this.curve(B, hod) * this.dayK(B, wd) / this.norm(B) * dt : 0, f = dt / BIZ.week;
    L.cust += W.cust * share; L.rev += W.rev * share; L.stock += W.stock * share; L.other += W.otherV * share;
    L.wages += W.wages * f; L.rent += W.rent * f; L.mgr += W.mgr * f; L.other += W.fixed * f;
    if (open) L.open += dt;
    // (the name moves toward what the place deserves, over a couple of weeks)
    const tg = this.repTarget(B, W);
    B.rep = clamp(B.rep + (tg - B.rep) * (1 - Math.exp(-dt / (BIZ.week * 1.4))), 0.5, 5);
  },
  soFar(B) { const L = B.wk; return L.rev + L.extra - L.stock - L.wages - L.rent - L.mgr - L.other; },
  booksLine(L, B) {
    const u = B ? ' ' + this.unit(B) : '';
    return `${L.cust ? `${bizN(L.cust)}${u} · ` : ''}takings ${fmtMoney(L.rev + (L.extra || 0))} · stock ${fmtMoney(L.stock)} · wages ${fmtMoney(L.wages)} · rent ${fmtMoney(L.rent)}${L.mgr ? ` · manager ${fmtMoney(L.mgr)}` : ''}${L.other ? ` · other ${fmtMoney(L.other)}` : ''}`;
  },
  // ---------- the weekly report ----------
  report(S) {
    const rows = [], at = S.next;
    let total = 0;
    for (const B of S.owned.slice()) {
      const L = B.wk, profit = L.rev + L.extra - L.stock - L.wages - L.rent - L.mgr - L.other;
      const row = Object.assign({ id: B.id, name: B.name, kind: B.kind, unit: this.unit(B), profit, rep: B.rep, note: B.notes.slice(0, 2).join('; ') }, L);
      if (B.kind === 'startup') this.suReport(B, row); else total += profit;
      rows.push(row);
      B.last = row; B.weeks = (B.weeks || 0) + 1; B.wk = this.ledger(); B.notes = [];
      B.luck = clamp(1 + bizGauss() * 0.06, 0.85, 1.15);
      B.mods = B.mods.filter(m => !m.until || m.until > at);
    }
    let short = 0;
    if (total > 0) { Save.d.bank = Math.round((Money.bank() + total) * 100) / 100; HUD.bankPulse && HUD.bankPulse(); }
    else if (total < 0) short = this.debit(-total);
    S.last = { at, day: Time.weekday(Math.floor(at / 24)), rows, total, short };
    S.stats.profit += total; S.stats.weeks++;
    Save.d.stats.bizProfit = (Save.d.stats.bizProfit || 0) + total;
    if (rows.length) {
      const n = rows.filter(r => r.kind !== 'startup').length, su = rows.filter(r => r.kind === 'startup');
      const head = n ? `${bizSgn(total)} ${total >= 0 ? 'into' : 'out of'} your account from ${n === 1 ? rows.find(r => r.kind !== 'startup').name : `${n} businesses`}` : '';
      const tail = su.map(r => `${r.name}: ${r.profit >= 0 ? 'made' : 'burned'} ${fmtMoney(Math.abs(r.profit))}${r.put ? `, you put in ${fmtMoney(r.put)}` : ''}`).join(' · ');
      HUD.big('The weekly report', [head, tail].filter(Boolean).join(' · ') + ' · your phone (I) has the books', total >= 0 ? 'good' : 'bad');
      HUD.bigT = 6;
      Audio.cash && total > 0 && Audio.cash();
    }
    // (not enough in the account to cover the loss: the staff go unpaid)
    if (short > 0) { const L = S.owned.filter(B => B.kind !== 'startup' && !B.ev); if (L.length) this.fire(pick(L), 'walkout'); }
    if (S.list) this.genList();
    Save.write();
  },
  // a loss: out of the account first, then your pocket; what's left over couldn't be paid
  debit(n) {
    const b = Money.bank(), fb = Math.min(b, n);
    Save.d.bank = Math.round((b - fb) * 100) / 100; n -= fb;
    if (n > 0) { const c = Math.min(Save.d.cash, n); Game.addCash(-c); n -= c; }
    HUD.bankPulse && HUD.bankPulse();
    return Math.max(0, n);
  },
  note(B, t) { B.log.unshift({ at: this.now(), t }); if (B.log.length > 8) B.log.length = 8; },
  // ---------- startups ----------
  suWeek(B, o = {}) {
    const U = B.su, I = BIZ_IDEAS[U.idea], M = this.modsFx(B), X = this.suFx(B);
    const m = BIZ.steps.startup[o.step !== undefined ? o.step : B.step], team = o.team !== undefined ? o.team : U.team, mk = o.mkt !== undefined ? o.mkt : U.mkt;
    const size = U.stage === 'build' ? 0 : U.size;
    const rev = size * I.arpu * m * X.arpu * M.rev, stock = size * I.ucost * X.ucost;
    const wages = I.team[team] * I.pay * (B.wageK || 1) * M.wage, mgr = B.mgr ? B.mgr.wage : 0;
    const other = I.mkt[mk] + rev * 0.03 + X.wk + M.wk;
    return { cust: size, rev, stock, wages, rent: BIZ.office, mgr, otherV: 0, fixed: other, other, profit: rev - stock - wages - BIZ.office - mgr - other, m, E: 1 };
  },
  // how fast it's growing, a week
  suG(B, o = {}) {
    const U = B.su, I = BIZ_IDEAS[U.idea], M = this.modsFx(B), X = this.suFx(B);
    const m = BIZ.steps.startup[o.step !== undefined ? o.step : B.step], team = o.team !== undefined ? o.team : U.team, mk = o.mkt !== undefined ? o.mkt : U.mkt;
    let g = I.g + BIZ_TEAM_G[team] + BIZ_MKT_G[mk] * I.mk - I.pk * (m - 1) + U.mom + M.g + X.g;
    if (U.stage === 'takeoff' && this.now() < (U.boost || 0)) g += 0.08;
    // (past the big time it slows: there are only so many people in the Bay)
    if (U.size > I.big) g -= 0.1 * Math.log2(U.size / I.big);
    return g;
  },
  // what it's worth: a few years of takings for something growing, what's in the bank for something that isn't
  suVal(B) {
    const U = B.su, I = BIZ_IDEAS[U.idea];
    if (U.stage === 'build') return Math.max(0, U.cash);
    const W = this.suWeek(B), g = this.suG(B);
    return Math.max(0, W.rev * 52 * I.mult * clamp(1 + 3 * g, 0.4, 3)) + Math.max(0, U.cash);
  },
  suAccrue(B, t0, t1) {
    const U = B.su, I = BIZ_IDEAS[U.idea], L = B.wk, f = (t1 - t0) / BIZ.week;
    if (U.stage === 'build' && t1 >= U.live) {
      U.stage = 'live'; U.size = I.seed * this.suFx(B).size;
      HUD.toast(`${B.name} is live: the first ${I.unit} are coming in.`);
      this.note(B, 'Live');
    }
    const W = this.suWeek(B);
    L.cust += W.cust * f; L.rev += W.rev * f; L.stock += W.stock * f; L.wages += W.wages * f; L.rent += W.rent * f; L.mgr += W.mgr * f; L.other += W.other * f;
    if (U.stage === 'live' || U.stage === 'takeoff') {
      U.size = Math.max(1, U.size * Math.pow(1 + Math.max(-0.5, this.suG(B)), f));
      if (U.stage === 'live' && U.size >= I.big) {
        U.stage = 'takeoff'; U.boost = t1 + BIZ.week * 3;
        this.note(B, 'Taking off');
        HUD.big(`${B.name} is taking off`, `${bizN(U.size)} ${I.unit} a week and climbing. Expect offers.`, 'good'); HUD.bigT = 6;
      }
    }
  },
  suReport(B, row) {
    const U = B.su, I = BIZ_IDEAS[U.idea];
    U.cash += row.profit;
    U.weeks++;
    if (U.stage !== 'build') U.hist = U.hist.concat([this.suG(B)]).slice(-4);
    U.mom = clamp(0.5 * U.mom + bizGauss() * I.sd, -0.25, 0.25);
    // (more going out than the company has: you put the money in, or it folds)
    if (U.cash < 0) {
      const need = -U.cash, short = this.debit(need);
      U.put += need - short; U.cash = 0; row.put = need - short;
      if (short > 0) { row.note = 'it folded: the money ran out'; this.fold(B, 'the money ran out'); return; }
      row.note = `you put in ${fmtMoney(need)}`;
    }
    const avg = U.hist.length ? U.hist.reduce((a, b) => a + b, 0) / U.hist.length : 1;
    if (U.stage === 'live' && U.weeks - U.build >= 5 && !B.ev && (avg < 0.02 || U.size < I.seed)) this.fire(B, 'struggle');
    else if ((U.stage === 'takeoff' || U.size > I.big * 0.6) && !B.ev && Math.random() < 0.45) this.fire(B, 'acquire');
  },
  // it's over: your share of what's left in its account comes back to you
  fold(B, why) {
    const S = this.S(), U = B.su, back = Math.round(Math.max(0, U.cash) * U.stake);
    S.owned = S.owned.filter(q => q !== B);
    if (back > 0) { Save.d.bank = Money.bank() + back; HUD.bankPulse && HUD.bankPulse(); }
    Save.d.stats.bizFolded = (Save.d.stats.bizFolded || 0) + 1;
    HUD.big(`${B.name} has closed`, `${bizCap(why)}${back ? ` · ${fmtMoney(back)} back to you` : ''}`, 'bad'); HUD.bigT = 5;
    if (this.cur === B) this.cur = null;
    Save.write();
    return `It's closed${back ? `: ${fmtMoney(back)} back to you` : ''}.`;
  },
  sellSU(B, amt, who) {
    const S = this.S(), U = B.su, mine = Math.round(amt * U.stake);
    S.owned = S.owned.filter(q => q !== B);
    Save.d.bank = Money.bank() + mine; HUD.bankPulse && HUD.bankPulse();
    S.stats.sold++; Save.d.stats.bizExits = (Save.d.stats.bizExits || 0) + 1;
    HUD.big(`${B.name}, sold`, `To ${who} for ${fmtMoney(amt)} · ${fmtMoney(mine)} into your account (you put in ${fmtMoney(U.put)})`, 'good'); HUD.bigT = 6;
    Audio.cash && Audio.cash();
    if (this.cur === B) this.cur = null;
    Save.write();
    return `Sold to ${who}: ${fmtMoney(mine)} to you.`;
  },
  // ---------- trouble ----------
  roll(S, t0, t1) {
    if (this.quiet || t1 - S.evAt < BIZ.evGap || !S.owned.length) return;
    const L = S.owned, n = L.length, o = Math.floor(Math.random() * n);
    for (let i = 0; i < n; i++) {
      const B = L[(i + o) % n];
      if (B.ev || t1 - B.since < BIZ.grace) continue;
      if (Math.random() >= BIZ.evRate * (t1 - t0) / BIZ.week) continue;
      const id = this.pickEvent(B);
      if (id && this.fire(B, id)) { S.evAt = t1; return; }
    }
  },
  pickEvent(B) {
    const c = [];
    let tot = 0;
    for (const id in BIZ_EVENTS) {
      const D = BIZ_EVENTS[id];
      if (!D.for(B)) continue;
      const w = typeof D.w === 'function' ? D.w(B) : D.w;
      if (w > 0) { c.push([id, w]); tot += w; }
    }
    let r = Math.random() * tot;
    for (const [id, w] of c) { r -= w; if (r <= 0) return id; }
    return c.length ? c[c.length - 1][0] : null;
  },
  fire(B, id, extra) {
    const D = BIZ_EVENTS[id];
    if (!D || B.ev || !this.S().owned.includes(B)) return null;
    const now = this.now();
    const E = Object.assign({ id, at: now, due: now + (D.due || BIZ.due) }, D.setup ? D.setup(B) : {}, extra || {});
    B.ev = E;
    if (D.now) D.now(B, E);
    if (B.mgr && D.mgr) E.mgrAt = now + rand(1, 3);
    const t = D.title(B, E).toLowerCase();
    if (E.mgrAt) HUD.toast(`${B.name}: ${t}. ${B.mgr.name} is dealing with it.`);
    else {
      HUD.toast(`${B.name}: ${t}. It needs you: your phone (I), Business.`);
      Audio.ui && Audio.ui();
      HUD.hint('bizEv', 'Trouble at a business of yours wants a decision: your phone (I), Business. Leave it a day and it decides itself, usually badly. A manager deals with it for you.');
    }
    Save.write();
    return E;
  },
  optOK(B, E, i) { const O = BIZ_EVENTS[E.id].opts[i]; return !!O && (!O.if || O.if(B, E)); },
  // managers' decisions coming due, and the ones nobody made
  events(S) {
    const now = this.now();
    for (const B of S.owned.slice()) {
      const E = B.ev;
      if (!E) continue;
      const D = BIZ_EVENTS[E.id];
      if (!D) { B.ev = null; continue; }
      if (E.mgrAt && B.mgr && D.mgr && now >= E.mgrAt) {
        let i = Math.random() < B.mgr.skill ? D.mgr[0] : D.mgr[1];
        if (!this.optOK(B, E, i)) i = D.mgr[0];
        if (!this.optOK(B, E, i)) i = D.opts.findIndex((O, k) => this.optOK(B, E, k));
        this.resolve(B, i, 'mgr');
      } else if (now >= E.due) this.resolve(B, D.none, 'none');
    }
    // (an offer someone said they'd think about)
    for (const B of S.owned) if (B.su && B.su.retry && now >= B.su.retry.at && !B.ev) { const R = B.su.retry; B.su.retry = null; this.fire(B, 'acquire', { amt: R.amt, who: R.who }); }
  },
  // i: the choice; by: 'you' (paid at the panel), 'mgr' or 'none' (what it costs goes on the books)
  resolve(B, i, by) {
    const E = B.ev;
    if (!E) return '';
    const D = BIZ_EVENTS[E.id], O = i >= 0 ? D.opts[i] : null, title = D.title(B, E);
    B.ev = null;
    let res;
    if (!O) res = D.lapse ? D.lapse(B, E) : 'Nothing came of it.';
    else {
      if (by !== 'you' && O.cost) this.books(B, O.cost(B, E));
      res = O.go(B, E);
    }
    const who = by === 'mgr' && B.mgr ? `${B.mgr.name}: ` : by === 'none' ? 'Nobody decided. ' : '';
    this.note(B, `${title}: ${who}${res}`);
    HUD.toast(`${B.name}: ${who}${res}`);
    Save.write();
    return res;
  },
  // what happens, for the events above
  rep(B, d) { B.rep = clamp(B.rep + d, 0.5, 5); },
  mod(B, k, x, weeks) { B.mods.push({ k, x, until: weeks ? this.now() + weeks * BIZ.week : 0 }); },
  shut(B, h, why) {
    const until = this.now() + h;
    if (!B.shut || B.shut.until < until) B.shut = { until, why };
    B.notes.push(`shut ${h >= 24 ? `${Math.round(h / 24)} day${h >= 36 ? 's' : ''}` : `${Math.round(h)} hours`}: ${why}`);
  },
  // n: a cost on this week's books (less than nothing: money in)
  books(B, n) { if (n >= 0) B.wk.other += n; else B.wk.extra += -n; },
  // how big the place is, for what trouble costs there
  scale(B) {
    if (B.kind === 'startup') return clamp(Math.sqrt(this.suWeek(B).wages * 3 / 20000), 0.5, 10);
    const X = this.econ(B);
    return clamp(Math.sqrt(X.cust * X.spend / 20000), 0.5, 10);
  },
  amt(B, base) { return bizNice(base * this.scale(B)); },
  // ---------- the broker's list (made the first time you look; new every Monday) ----------
  list() {
    const S = this.S();
    if (!S.list || this.now() >= (S.list.until || 0)) this.genList();
    S.list.items = S.list.items.filter(L => !this.ownedKey(L.key));
    return S.list.items;
  },
  genList() {
    const S = this.S(), items = [], used = new Set();
    const pool = Shops.list.filter(s => BIZ_SIGN[s.name] && s.idx < 64 && s.D >= 5 && s.ru1 - s.ru0 >= 4.4 && !this.ownedKey(this.shopKey(s)));
    // (one of each kind if there is one, then any)
    const byKind = {};
    for (const s of pool) (byKind[s.kind] = byKind[s.kind] || []).push(s);
    for (const k of Object.keys(byKind).sort(() => Math.random() - 0.5)) if (items.length < BIZ.listN) { const s = pick(byKind[k]); used.add(s.id); items.push(this.listing(s)); }
    for (let t = 0; t < 60 && items.length < BIZ.listN && pool.length; t++) { const s = pick(pool); if (!used.has(s.id)) { used.add(s.id); items.push(this.listing(s)); } }
    items.sort((a, b) => a.ask - b.ask);
    S.list = { until: S.next, items };
  },
  // what a place on the list is: its name, its figures in an ordinary week, and what they're asking (about half a
  // year of profit)
  listing(s) {
    const [, label] = BIZ_SIGN[s.name];
    const L = { key: this.shopKey(s), kind: 'eatery', sub: s.kind, sign: s.name, idx: s.idx, sid: s.id, w: s.wealth || 0, x: s.door.x, z: s.door.z, name: this.nameFor(s), label, district: districtName(s.door.x, s.door.z), q: Math.round(rand(2.2, 3.9) * 10) / 10 };
    const T = this.make(L), W = this.week(T, { luck: false });
    L.rev = W.rev; L.profit = W.profit; L.cust = W.cust; L.staff = this.econ(T).staff;
    L.ask = bizNice(Math.max(W.profit, W.rev * 0.08) * 26 * rand(0.92, 1.08));
    return L;
  },
  big(kind) {
    const G = BIZ_BIG[kind], at = G.where() || { x: 0, z: 0 };
    const L = { key: kind, kind, name: G.name, label: G.label, x: at.x, z: at.z, district: districtName(at.x, at.z), q: G.q, ask: G.ask };
    const T = this.make(L), W = this.week(T, { luck: false });
    L.rev = W.rev; L.profit = W.profit; L.cust = W.cust; L.staff = this.econ(T).staff;
    return L;
  },
  listedShop(shop) { const S = this.S(); if (!S.list || !shop) return null; const k = this.shopKey(shop); return S.list.items.find(L => L.key === k) || null; },
  nameFor(s) {
    const R = mulberry32((s.h ^ 0x2545f491) >>> 0), pk = a => a[Math.floor(R() * a.length)], N = BIZ_NAMES, noun = BIZ_SIGN[s.name][0];
    if (s.name === 'NIGHTCLUB') return pk(N.club);
    if (s.name === 'PUB') return `The ${pk(N.pub)}`;
    if (s.name === 'LOUNGE') return `The ${pk(N.lounge)} Lounge`;
    if (s.name === 'SPORTS BAR') return `${pk(N.sports)} Sports Bar`;
    return R() < 0.5 ? `${pk(N.owner)}'s ${noun}` : `${pk(N.adj)} ${noun}`;
  },
  // ---------- buying, starting, selling ----------
  make(L) {
    const now = this.now();
    return { id: 0, kind: L.kind, key: L.key, name: L.name, label: L.label, sub: L.sub || null, sign: L.sign || null, idx: L.idx || 0, sid: L.sid, w: L.w || 0, x: L.x, z: L.z, district: L.district || '',
      paid: L.ask || 0, base: L.ask || 0, since: now, visit: now, step: 2, q: L.q || 2.5, rep: L.q || 2.5, ups: {}, upSpent: 0, mods: [], mgr: null, ev: null,
      wk: this.ledger(), last: null, log: [], notes: [], weeks: 0, luck: 1 };
  },
  // (paid for already: the panel took the money)
  buy(L) {
    const S = this.S();
    if (this.ownedKey(L.key)) return null;
    const B = this.make(L);
    B.id = S.seq++;
    B.p0 = this.week(B, { luck: false }).profit;
    S.owned.push(B);
    if (S.list) S.list.items = S.list.items.filter(q => q.key !== L.key);
    S.stats.bought++; Save.d.stats.bizBought = (Save.d.stats.bizBought || 0) + 1;
    this.note(B, `Bought for ${fmtMoney(L.ask)}`);
    HUD.big('It\'s yours', `${B.name}: the keys, the books and ${this.econ(B).staff} staff. The books close every Monday at 9.`, 'good'); HUD.bigT = 5;
    HUD.hint('biz', 'Your businesses are in your phone (I), under Business, and at the counter or desk of each: set the prices, hire a manager, buy upgrades. The books close every Monday at nine; the profit goes into your account.');
    Save.write();
    return B;
  },
  start(id) {
    const S = this.S(), I = BIZ_IDEAS[id], T = this.office(), now = this.now();
    if (!I || !T || this.mySU().some(B => B.su.idea === id)) return null;
    const B = this.make({ kind: 'startup', key: `su:${id}:${S.seq}`, name: I.name, label: I.label, x: T.x, z: T.z, ask: I.setup, q: 2.5, district: 'Downtown' });
    B.id = S.seq++;
    B.suite = BIZ.suites[this.mySU().length % BIZ.suites.length];
    B.su = { idea: id, stage: 'build', live: now + I.build * BIZ.week, size: 0, team: 1, mkt: 1, cash: I.setup, put: I.setup, stake: 1, mom: 0, hist: [], weeks: 0, build: I.build };
    S.owned.push(B);
    S.stats.started++; Save.d.stats.bizStarted = (Save.d.stats.bizStarted || 0) + 1;
    this.note(B, `Started with ${fmtMoney(I.setup)}`);
    HUD.big(`${I.name}`, `${bizCap(I.label)}, in suite ${B.suite} of Cobalt Tower. ${I.build} weeks to build it; ${fmtMoney(I.setup)} in its account.`, 'good'); HUD.bigT = 5;
    HUD.hint('bizSU', 'A startup spends its own account (what you put in) on the team, the office and marketing. When it runs dry the week\'s shortfall comes out of yours. It grows, or it stalls; if it takes off, the offers come. Manage it from your phone, or at Cobalt Tower.');
    this.signDirty = true;
    Save.write();
    return B;
  },
  // what a buyer would pay now: a little under what you paid (buying and selling costs), more for a better name and
  // better takings than when you bought it, and most of what went into upgrades
  value(B) {
    if (B.kind === 'startup') return this.suVal(B) * B.su.stake;
    const W = this.week(B, { luck: false }), p0 = B.p0 || Math.max(1, this.week(B, { luck: false, rep: B.q }).profit);
    const k = clamp(0.88 + 0.1 * (B.rep - B.q) + 0.25 * (W.profit / Math.max(1, Math.abs(p0)) - 1), 0.4, 2);
    return Math.max(0, B.base * k + B.upSpent * 0.6);
  },
  sell(B) {
    const S = this.S(), net = bizNice(this.value(B) * (1 - BIZ.fee)) + Math.round(this.soFar(B));
    S.owned = S.owned.filter(q => q !== B);
    if (net >= 0) Save.d.bank = Money.bank() + net; else this.debit(-net);
    HUD.bankPulse && HUD.bankPulse();
    S.stats.sold++;
    HUD.big('Sold', `${B.name}: ${fmtMoney(net)} into your account`, 'good'); HUD.bigT = 5;
    Audio.cash && Audio.cash();
    if (this.cur === B) this.cur = null;
    this.signDirty = true;
    Save.write();
  },
  // ---------- running it ----------
  skillWord(s) { return s >= 0.8 ? 'excellent' : s >= 0.65 ? 'good' : 'steady'; },
  cands(B) {
    const now = this.now();
    if (!Array.isArray(B.cands) || now > (B.candT || 0)) {
      const base = B.kind === 'startup' ? 3800 : this.econ(B).mgr;
      B.cands = [0.5, 0.68, 0.86].map(sk => {
        const skill = Math.round(clamp(sk + rand(-0.06, 0.06), 0.4, 0.95) * 100) / 100, fem = Math.random() < 0.5;
        return { name: `${pick(fem ? BIZ_NAMES.fem : BIZ_NAMES.male)} ${pick(BIZ_NAMES.last)}`, fem, skill, wage: bizNice(base * (0.7 + 0.6 * skill)) };
      });
      B.candT = now + BIZ.week;
    }
    return B.cands;
  },
  hire(B, c) {
    B.mgr = Object.assign({}, c, { since: this.now() });
    B.cands = null;
    this.note(B, `Hired ${c.name}`);
    HUD.toast(`${c.name} runs ${B.name} now: ${fmtMoney(c.wage)} a week.`);
    // (whatever's waiting on you, they pick up)
    const E = B.ev;
    if (E && !E.mgrAt && BIZ_EVENTS[E.id].mgr) E.mgrAt = this.now() + rand(1, 3);
    Save.write();
  },
  upgrade(B, u, cost) {
    B.ups[u.id] = true; B.upSpent += cost;
    if (B.kind === 'startup' && u.size && B.su.stage !== 'build') B.su.size *= u.size;
    this.note(B, `${u.name} (${fmtMoney(cost)})`);
    HUD.toast(`${B.name}: ${u.name.toLowerCase()}, done.`);
    Save.write();
  },
  setStep(B, s) {
    B.step = s;
    HUD.toast(`${B.name}: ${BIZ.priceOf[this.fam(B)].toLowerCase()} now ${BIZ.stepNames[s].toLowerCase()}.`);
    Save.write();
  },
  gps(B) { const w = this.where(B); if (!w) return; Game.waypoint = { x: w.x, z: w.z, name: B.name }; HUD.toast(`Your GPS is set for ${B.name}.`); },
  // ---------- at your own place ----------
  atWhich() {
    const P = Player, S = this.S();
    if (!S.owned.length) return null;
    if (Interiors.inside) return this.ofShop(Interiors.inside);
    for (const B of S.owned) {
      if (B.kind === 'eatery') continue;
      if (B.kind === 'startup') { const T = this.office(); if (T && d2(P.x, P.z, T.x, T.z) < 8 * 8) return B; continue; }
      const G = BIZ_BIG[B.kind];
      if (G && G.at(P.x, P.z)) return B;
    }
    return null;
  },
  staffOf(B) {
    if (B.kind === 'eatery') { const s = this.shopOf(B), rec = s && Interiors.built.get(s.id); return rec ? rec.peds.find(p => p.staff && !p.dead && !p.removed && p.staff !== 'dj') || null : null; }
    const G = BIZ_BIG[B.kind];
    return G ? G.staff() : null;
  },
  hello() { const h = Time.hour; return Math.random() < 0.5 ? (h < 12 && h >= 5 ? 'Morning, boss.' : h >= 18 || h < 5 ? 'Evening, boss.' : 'Afternoon, boss.') : pick(BIZ_HELLO); },
  greet(B) { const p = this.staffOf(B); if (p) Brain.bark(p, this.hello(), 2.6, 'calm'); return !!p; },
  perks(S) {
    const here = this.atWhich();
    if (here) {
      here.visit = this.now();
      if (this.here !== here) { this.here = here; this.hereT = Game.time; this.greeted = false; }
      // (once someone's there to say it: the room fills as you walk in)
      if (!this.greeted && Game.time - this.hereT > 1.2 && (this.greet(here) || Game.time - this.hereT > 8)) this.greeted = true;
    } else this.here = null;
    // the Gilded Tide: chips on the house, once a day
    const C = this.ofKind('casino');
    if (C && Casino.inside() && C.chipDay !== (Save.d.day || 0)) {
      C.chipDay = Save.d.day || 0;
      Save.d.chips = (Save.d.chips || 0) + BIZ.chips;
      HUD.toast(`The pit boss: "Good to see you, boss. ${BIZ.chips.toLocaleString()} in chips, on the house."`);
    }
    // the Coral Crown: what goes on your bill is on the house
    if (this.owns('hotel') && Hotel.stay) for (const b of Hotel.stay.bill) if (b.price) { b.price = 0; b.name += ' (on the house)'; }
  },
  // ---------- E at the counter, the desk, the office ----------
  spotText(sp) { return typeof sp.text === 'function' ? sp.text() : sp.text; },
  spot() {
    const P = Player;
    if (P.vehicle || P.state !== 'foot' || Acts.cur || HUD.shopOpen) return null;
    // a counter in a café, a restaurant, a bar or a club: yours, or one that's for sale
    if (Interiors.inside) {
      const shop = Interiors.inside, sp = Interiors.spot();
      if (!sp || !/^(Order|Coffee)/.test(this.spotText(sp))) return null;
      const B = this.ofShop(shop);
      if (B) return { k: 'counter', B, sp, shop };
      const L = this.listedShop(shop);
      return L ? { k: 'listed', L, sp, shop } : null;
    }
    // Larkspur's desk (yours, or ask about it)
    if (Dealer.at(P.x, P.z) && d2(P.x, P.z, DEALER.desk.x, DEALER.desk.z + 1.3) < 1.6 * 1.6) {
      const B = this.ofKind('dealer');
      if (B || (Dealer.isOpen() && Dealer.staffL.some(p => !p.removed && !p.dead && p.dealerStaff === 'desk'))) return { k: 'desk', B };
    }
    const H = this.ofKind('hotel');
    if (H && Hotel.spot() === 'desk') return { k: 'hotel', B: H };
    const W = this.ofKind('bowling');
    if (W && !Bowling.session && Bowling.isOpen() && Bowling.spot() === 'desk') return { k: 'bowling', B: W };
    const C = this.ofKind('cinema');
    if (C && Cinema.isOpen()) { const c = Cinema.spot(); if (c === 'booth' || c === 'counter') return { k: 'cinema', B: C, booth: c === 'booth' }; }
    const T = this.office();
    if (T && d2(P.x, P.z, T.x, T.z) < 2.4 * 2.4 && Math.abs(P.y - groundHeight(T.x, T.z)) < 2) return { k: 'office' };
    return null;
  },
  prompt(key) {
    const s = this.spot();
    if (!s) return null;
    const E = key('E');
    if (s.k === 'counter') return `${E} ${s.B.name} is yours: ${this.spotText(s.sp).replace(/\s*\(\$[\d.,]+\)$/, '').toLowerCase()} on the house, or run the place`;
    if (s.k === 'listed') return `${E} ${this.spotText(s.sp)} · this place is for sale (${fmtMoney(s.L.ask)})`;
    if (s.k === 'desk') return s.B ? `${E} Your desk: run ${s.B.name}` : `${E} Ask the manager about buying the place`;
    if (s.k === 'hotel') return `${E} The desk: your room's on the house, or run the hotel`;
    if (s.k === 'bowling') return `${E} The desk: a lane on the house, or run the place`;
    if (s.k === 'cinema') return s.booth ? `${E} The box office: on the house, or run the place` : `${E} Refreshments, on the house`;
    if (s.k === 'office') { const n = this.mySU().length; return n ? `${E} Cobalt Tower: your office${n > 1 ? 's' : ` (${this.mySU()[0].name})`}` : `${E} Cobalt Tower: rent an office, start a company`; }
    return null;
  },
  interact() {
    const s = this.spot();
    if (!s) return false;
    Audio.ui && Audio.ui();
    if (s.k === 'counter') { this.counterPanel(s); return true; }
    if (s.k === 'listed') { this.listedPanel(s); return true; }
    if (s.k === 'desk') { if (s.B) this.manage(s.B); else this.broker('big', 'dealer'); return true; }
    if (s.k === 'hotel') { Hotel.desk(); this.comp(s.B); return true; }
    if (s.k === 'bowling') { Bowling.desk(); this.comp(s.B, ['bwa']); return true; }
    if (s.k === 'cinema') { if (s.booth) Cinema.boxOffice(); else Cinema.counter(); this.comp(s.B); return true; }
    if (s.k === 'office') { this.officePanel(); return true; }
    return false;
  },
  // the place's own panel, with everything on the house and a way into the books
  comp(B, skip = []) {
    const O = HUD.shopOpts;
    if (!HUD.shopOpen || !O || typeof O.items !== 'function') return;
    const f = O.items, sub = O.sub;
    O.items = () => {
      const L = f();
      for (const it of L) if (it.price > 0 && it.custom && !skip.includes(it.id)) { it.price = 0; it.btnText = 'On the house'; }
      if (L.length < 9 && !L.some(it => it.id === 'bizRun')) L.push({ id: 'bizRun', name: `Run ${B.name} ▸`, desc: 'Prices, a manager, upgrades, the books', price: 0, btnText: 'Open', keepOpen: true, custom: () => this.manage(B) });
      return L;
    };
    O.sub = () => `"${this.hello()}" It's on the house. ` + (typeof sub === 'function' ? sub() : sub || '');
    $('shopSub').textContent = O.sub();
    HUD.renderShop();
  },
  counterPanel(s) {
    const { B, sp, shop } = s, what = this.spotText(sp).replace(/\s*\(\$[\d.,]+\)$/, '');
    HUD.openShop('custom', {
      title: B.name,
      sub: `"${this.hello()}" ★ ${B.rep.toFixed(1)} · this week so far ${bizSgn(this.soFar(B))}${B.ev && !B.ev.mgrAt ? ' · something needs you' : ''}`,
      items: () => [
        { id: 'order', name: `${what}: on the house`, desc: 'It\'s your place', price: 0, btnText: 'On the house', custom: () => sp.fn(sp, shop) },
        { id: 'run', name: 'Run the place ▸', desc: 'Prices, a manager, upgrades, the books', price: 0, btnText: 'Open', keepOpen: true, custom: () => this.manage(B) },
        { id: 'leave', name: 'That\'s all', desc: '', price: 0, btnText: 'Close', custom: () => {} },
      ],
    });
  },
  listedPanel(s) {
    const { L, sp, shop } = s, txt = this.spotText(sp), price = (txt.match(/\$[\d.,]+/) || [''])[0];
    HUD.openShop('custom', {
      title: L.name,
      sub: `"We're selling up, as it happens. The broker has the figures." ${bizCap(L.label)}, ${L.district} · ★ ${L.q.toFixed(1)} · ${L.staff} staff · takes about ${fmtMoney(L.rev)} a week, clears about ${fmtMoney(L.profit)}.`,
      items: () => [
        { id: 'order', name: txt.replace(/\s*\(\$[\d.,]+\)$/, ''), desc: 'Like anyone else', price: 0, btnText: price || 'Order', custom: () => { if (Brain.on && !Brain.serve(shop)) return; sp.fn(sp, shop); } },
        { id: 'buyit', name: `Buy ${L.name}`, desc: 'The keys, the books and the staff, today', price: L.ask, keepOpen: true, custom: () => { const B = this.buy(L); if (B) this.manage(B); } },
        { id: 'leave', name: 'Not today', desc: '', price: 0, btnText: 'Leave', custom: () => {} },
      ],
    });
  },
  // ---------- the panels: running a business ----------
  manage(B, view) {
    if (Dating.ph) Dating.closePhone();
    this.cur = B; this.view = view || 'main';
    HUD.openShop('custom', { title: B.name, sub: () => this.subLine(B), items: () => this.items(B) });
  },
  back() { return { id: 'back', name: '← Back', desc: '', price: 0, btnText: 'Back', keepOpen: true, custom: () => { this.view = 'main'; } }; },
  info(id, name, desc, btn) { return { id, name, desc, price: 0, btnText: btn, keepOpen: true, custom: () => {} }; },
  items(B) {
    if (!this.S().owned.includes(B)) return [{ id: 'gone', name: 'It isn\'t yours any more', desc: '', price: 0, btnText: 'Close', custom: () => {} }];
    const v = this.view;
    if (v === 'prices') return this.priceItems(B);
    if (v === 'mgr') return this.mgrItems(B);
    if (v === 'ups') return this.upItems(B);
    if (v === 'ev' && B.ev) return this.evItems(B);
    if (v === 'sell') return B.kind === 'startup' ? this.suExitItems(B) : this.sellItems(B);
    if ((v === 'team' || v === 'mkt') && B.su) return this.suLever(B, v);
    if (v === 'money' && B.su) return this.suMoney(B);
    this.view = 'main';
    return B.kind === 'startup' ? this.suMain(B) : this.mainItems(B);
  },
  subLine(B) {
    if (!this.S().owned.includes(B)) return '';
    const v = this.view;
    if (v === 'ev' && B.ev) { const D = BIZ_EVENTS[B.ev.id]; return `${D.title(B, B.ev)}. ${bizCap(D.text(B, B.ev))} ${B.ev.mgrAt && B.mgr ? `${B.mgr.name} is dealing with it, or you can.` : `Decide by ${this.when(B.ev.due)}.`}`; }
    if (v === 'prices') return B.kind === 'startup' ? 'Cheaper sells more and grows faster; dearer makes more on each one, and grows slower.' : 'What you charge, against what people round here expect to pay. Too dear and they stay away, and the reviews turn; too cheap and you\'re run off your feet for nothing.';
    if (v === 'mgr') return B.mgr ? `${B.mgr.name} runs it for you: trouble gets dealt with (not always as well as you would), and the place is kept up when you're not around.` : 'A manager deals with trouble for you (not always as well as you would), and keeps the place up when you\'re not around.';
    if (v === 'ups') return 'Each one pays for itself, some sooner than others.';
    if (v === 'sell') return B.kind === 'startup' ? 'A quick sale to whoever will have it, or close it down.' : 'The broker finds a buyer at what it\'s worth now (the takings, the name, the upgrades), less 6%.';
    if (v === 'team') return 'More people: faster growth, and more wages every week.';
    if (v === 'mkt') return 'Marketing: faster growth, for what it costs every week.';
    if (v === 'money') return 'The company spends its own account. Put more in to keep it going; when it\'s making money, pay yourself what it doesn\'t need.';
    if (B.kind === 'startup') return this.suSub(B);
    const W = this.week(B), now = this.now();
    const st = B.shut && now < B.shut.until ? `shut till ${this.when(B.shut.until)} (${B.shut.why})` : this.openAt(B, Time.hour) ? 'open now' : 'closed now';
    return `${bizCap(B.label)}${B.district ? `, ${B.district}` : ''} · ★ ${B.rep.toFixed(1)} · ${st} · about ${bizN(W.cust)} ${this.unit(B)} a week${W.full ? ' (full)' : ''} · this week so far ${bizSgn(this.soFar(B))}${B.mgr ? ` · run by ${B.mgr.name}` : this.away(B) ? ' · nobody\'s been in charge this week' : ''}`;
  },
  go(id, name, desc, btn, view) { return { id, name, desc, price: 0, btnText: btn, keepOpen: true, custom: () => { this.view = view; } }; },
  evRow(B) { return this.go('ev', `Needs you: ${BIZ_EVENTS[B.ev.id].title(B, B.ev).toLowerCase()} ▸`, B.ev.mgrAt && B.mgr ? `${B.mgr.name} is on it` : `Decide by ${this.when(B.ev.due)}, or it decides itself`, 'Decide', 'ev'); },
  mainItems(B) {
    const out = [], W = this.week(B), U = this.upList(B), done = U.filter(u => B.ups[u.id]).length, nx = U.find(u => !B.ups[u.id]);
    if (B.ev) out.push(this.evRow(B));
    out.push(this.go('prices', `${BIZ.priceOf[this.fam(B)]}: ${BIZ.stepNames[B.step]} ▸`, `About ${bizN(W.cust)} ${this.unit(B)} a week at these prices; profit about ${bizSgn(W.profit)} a week`, 'Change', 'prices'));
    out.push(this.go('mgr', B.mgr ? `Manager: ${B.mgr.name} ▸` : 'Hire a manager ▸', B.mgr ? `${fmtMoney(B.mgr.wage)} a week · ${this.skillWord(B.mgr.skill)}` : 'Deals with trouble for you; keeps the place up when you\'re away', B.mgr ? 'See' : 'Hire', 'mgr'));
    out.push(this.go('ups', 'Upgrades ▸', `${done} of ${U.length} done${nx ? ` · next: ${nx.name.toLowerCase()} (${fmtMoney(this.upCost(B, nx))})` : ''}`, 'See', 'ups'));
    out.push(this.info('books', 'This week so far', this.booksLine(B.wk, B), bizSgn(this.soFar(B))));
    if (B.last) out.push(this.info('last', 'Last week', this.booksLine(B.last, B), bizSgn(B.last.profit)));
    out.push({ id: 'go', name: 'Go there', desc: `${B.district || 'On the map'}: sets your GPS`, price: 0, btnText: 'GPS', custom: () => this.gps(B) });
    out.push(this.go('sell', 'Sell it ▸', `About ${fmtMoney(bizNice(this.value(B) * (1 - BIZ.fee)))} after the broker's fee`, 'Sell', 'sell'));
    return out;
  },
  priceItems(B) {
    const out = [], fam = this.fam(B), su = B.kind === 'startup';
    for (let s = 0; s < 5; s++) {
      const W = this.week(B, { step: s, luck: false }), m = BIZ.steps[fam][s], pct = Math.round((m - 1) * 100);
      const val = (W.E - m) * 3, word = su ? ` · growth ${Math.round(this.suG(B, { step: s }) * 100)}% a week` : val < -0.2 ? ' · dear: the reviews will turn' : val > 0.2 ? ' · good value: word gets round' : '';
      out.push({ id: 'p' + s, name: `${BIZ.stepNames[s]} (${pct ? `${pct > 0 ? '+' : ''}${pct}%` : 'the going rate'})`, desc: `About ${bizN(W.cust)} ${this.unit(B)} a week · takings ${fmtMoney(W.rev)} · profit about ${bizSgn(W.profit)}${word}`, price: 0, btnText: s === B.step ? 'Now' : 'Set', ok: s !== B.step, keepOpen: true, custom: () => this.setStep(B, s) });
    }
    out.push(this.back());
    return out;
  },
  mgrItems(B) {
    const out = [];
    if (B.mgr) {
      const m = B.mgr;
      out.push(this.info('m', `${m.name}, ${this.skillWord(m.skill)}`, `${fmtMoney(m.wage)} a week · gets trouble right about ${Math.round(m.skill * 10)} times in 10 · since ${Time.weekday(Math.floor(m.since / 24))}`, '—'));
      out.push({ id: 'fire', name: `Let ${m.name.split(' ')[0]} go`, desc: 'Two weeks\' pay, and it\'s down to you again', price: m.wage * 2, keepOpen: true, custom: () => { B.mgr = null; this.note(B, `Let ${m.name} go`); HUD.toast(`${m.name} has cleared their desk.`); this.view = 'main'; Save.write(); } });
    } else for (const c of this.cands(B)) out.push({ id: 'hire', name: c.name, desc: `${bizCap(this.skillWord(c.skill))}: gets trouble right about ${Math.round(c.skill * 10)} times in 10 · ${fmtMoney(c.wage)} a week`, price: 0, btnText: 'Hire', keepOpen: true, custom: () => { this.hire(B, c); this.view = 'main'; } });
    out.push(this.back());
    return out;
  },
  upItems(B) {
    const out = this.upList(B).map(u => { const cost = this.upCost(B, u), own = !!B.ups[u.id]; return { id: 'up:' + u.id, name: u.name, desc: u.desc, price: own ? 0 : cost, owned: own, ownedText: 'Done', keepOpen: true, custom: () => this.upgrade(B, u, cost) }; });
    out.push(this.back());
    return out;
  },
  evItems(B) {
    const E = B.ev, D = BIZ_EVENTS[E.id], out = [];
    D.opts.forEach((O, i) => {
      if (O.if && !O.if(B, E)) return;
      const cost = O.cost ? O.cost(B, E) : 0;
      out.push({ id: 'ev' + i, name: typeof O.t === 'function' ? O.t(B, E) : O.t, desc: O.d ? O.d(B, E) : '', price: cost, btnText: cost ? undefined : 'Choose', keepOpen: true, custom: () => { this.resolve(B, i, 'you'); this.view = 'main'; if (!this.S().owned.includes(B)) HUD.closeShop(); } });
    });
    out.push({ id: 'later', name: 'Decide later', desc: `It waits till ${this.when(E.due)}`, price: 0, btnText: 'Later', keepOpen: true, custom: () => { this.view = 'main'; } });
    return out;
  },
  sellItems(B) {
    const v = this.value(B), net = bizNice(v * (1 - BIZ.fee)), so = Math.round(this.soFar(B));
    return [
      { id: 'sell', name: `Sell ${B.name}`, desc: `It's worth about ${fmtMoney(v)} now: ${fmtMoney(net)} after the broker's 6%${Math.abs(so) >= 1 ? `, ${so >= 0 ? 'plus' : 'less'} this week's ${so >= 0 ? 'profit' : 'loss'} so far` : ''}`, price: 0, btnText: fmtMoney(net + so), custom: () => this.sell(B) },
      this.back(),
    ];
  },
  // ---------- the panels: a startup ----------
  suSub(B) {
    const U = B.su, I = BIZ_IDEAS[U.idea], W = this.suWeek(B), g = this.suG(B);
    const stage = U.stage === 'build' ? `building it: out ${this.when(U.live)}` : `${bizN(U.size)} ${I.unit} a week, ${g >= 0 ? 'growing' : 'shrinking'} ${Math.abs(Math.round(g * 100))}% a week${U.stage === 'takeoff' ? ' (taking off)' : ''}`;
    return `${bizCap(I.what)}. Suite ${B.suite}, Cobalt Tower. ${bizCap(stage)} · the company has ${fmtMoney(U.cash)} · ${W.profit >= 0 ? 'making' : 'burning'} ${fmtMoney(Math.abs(W.profit))} a week · you own ${Math.round(U.stake * 100)}%`;
  },
  suMain(B) {
    const U = B.su, I = BIZ_IDEAS[U.idea], out = [], ups = this.upList(B), done = ups.filter(u => B.ups[u.id]).length;
    if (B.ev) out.push(this.evRow(B));
    out.push(this.go('team', `The team: ${BIZ_TEAM[U.team]} (${I.team[U.team]} people) ▸`, `${fmtMoney(I.team[U.team] * I.pay * (B.wageK || 1))} a week in wages`, 'Change', 'team'));
    out.push(this.go('mkt', `Marketing: ${BIZ_MKT[U.mkt]} ▸`, U.mkt ? `${fmtMoney(I.mkt[U.mkt])} a week` : 'Word of mouth only', 'Change', 'mkt'));
    const each = I.arpu * BIZ.steps.startup[B.step] * this.suFx(B).arpu;
    out.push(this.go('prices', `Pricing: ${BIZ.stepNames[B.step]} ▸`, `${each < 100 ? fmtCents(each) : fmtMoney(each)} on each of the ${I.unit}`, 'Change', 'prices'));
    out.push(this.go('money', 'Money ▸', `The company has ${fmtMoney(U.cash)}; ${fmtMoney(U.put)} put in so far`, 'See', 'money'));
    out.push(this.go('ups', 'Big moves ▸', `${done} of ${ups.length} made`, 'See', 'ups'));
    out.push(this.go('mgr', B.mgr ? `COO: ${B.mgr.name} ▸` : 'Hire a COO ▸', B.mgr ? `${fmtMoney(B.mgr.wage)} a week · deals with the day-to-day trouble` : 'Deals with the day-to-day trouble (the big decisions stay yours)', B.mgr ? 'See' : 'Hire', 'mgr'));
    out.push(this.info('books', 'This week so far', this.booksLine(B.wk, B), bizSgn(this.soFar(B))));
    out.push(this.go('sell', 'Sell or shut down ▸', `Worth about ${fmtMoney(this.suVal(B))} as it stands (your share ${Math.round(U.stake * 100)}%)`, 'See', 'sell'));
    return out;
  },
  suLever(B, v) {
    const U = B.su, I = BIZ_IDEAS[U.idea], out = [], team = v === 'team';
    for (let i = 0; i < 3; i++) {
      const g = Math.round(this.suG(B, team ? { team: i } : { mkt: i }) * 100), cost = team ? I.team[i] * I.pay * (B.wageK || 1) : I.mkt[i], cur = team ? U.team : U.mkt;
      out.push({ id: v + i, name: team ? `${BIZ_TEAM[i]}: ${I.team[i]} people` : `${BIZ_MKT[i]}${i ? '' : ' (word of mouth)'}`, desc: `${fmtMoney(cost)} a week · growth about ${g}% a week`, price: 0, btnText: i === cur ? 'Now' : 'Set', ok: i !== cur, keepOpen: true, custom: () => { if (team) U.team = i; else U.mkt = i; HUD.toast(`${B.name}: ${team ? `a ${BIZ_TEAM[i].toLowerCase()} team` : `${BIZ_MKT[i].toLowerCase()} marketing`} from now on.`); Save.write(); } });
    }
    out.push(this.back());
    return out;
  },
  suMoney(B) {
    const U = B.su, W = this.suWeek(B), keep = (W.wages + W.rent + W.other + W.mgr) * 8, spare = Math.max(0, U.cash - keep);
    const put = n => ({ id: 'put' + n, name: `Put in ${fmtMoney(n)}`, desc: `Into the company's account (${fmtMoney(U.put)} so far)`, price: n, keepOpen: true, custom: () => { U.cash += n; U.put += n; this.note(B, `You put in ${fmtMoney(n)}`); HUD.toast(`${fmtMoney(n)} into ${B.name}'s account.`); Save.write(); } });
    return [
      put(50000), put(250000),
      { id: 'pay', name: 'Pay yourself', desc: spare > 1000 ? `What it doesn't need (it keeps two months' costs): ${fmtMoney(spare)}, your share ${fmtMoney(spare * U.stake)}` : 'Nothing spare: it needs what it has', price: 0, btnText: spare > 1000 ? fmtMoney(spare * U.stake) : '—', ok: spare > 1000, keepOpen: true, custom: () => { const mine = Math.round(spare * U.stake); U.cash -= spare; Save.d.bank = Money.bank() + mine; HUD.bankPulse && HUD.bankPulse(); this.note(B, `Paid you ${fmtMoney(mine)}`); HUD.toast(`${fmtMoney(mine)} into your account from ${B.name}.`); Save.write(); } },
      this.back(),
    ];
  },
  suExitItems(B) {
    const U = B.su, v = this.suVal(B), quick = bizNice(Math.max(U.cash, v * 0.6)), back = Math.round(Math.max(0, U.cash) * U.stake);
    const out = [];
    if (U.stage !== 'build' && v > U.cash * 1.1) out.push({ id: 'quick', name: 'Find a buyer, quickly', desc: `A quick sale goes cheap: about ${fmtMoney(quick)} for the company, ${fmtMoney(quick * U.stake)} to you`, price: 0, btnText: fmtMoney(quick * U.stake), custom: () => this.sellSU(B, quick, 'a buyer the broker found') });
    out.push({ id: 'shut', name: 'Shut it down', desc: `The team goes, the office goes; ${back ? `${fmtMoney(back)} (your share of its account) back to you` : 'there\'s nothing left in its account'}`, price: 0, btnText: 'Shut it', custom: () => this.fold(B, 'you shut it down') });
    out.push(this.back());
    return out;
  },
  // ---------- the panels: buying, starting, the report ----------
  broker(view, only) {
    if (Dating.ph) Dating.closePhone();
    this.bview = view || 'list'; this.bonly = only || null;
    HUD.openShop('custom', {
      title: 'Harbor & Main Business Brokers',
      sub: () => this.bview === 'big' ? (this.bonly ? '"The owners would sell, at the right price. Here are the figures."' : 'The big ones. Everything\'s for sale at the right price.') : `For sale this week (a new list ${this.when(this.S().next)}). What each takes and clears in an ordinary week at fair prices.`,
      items: () => this.brokerItems(),
    });
  },
  brokerItems() {
    const out = [], buy = L => () => { const B = this.buy(L); if (B) this.manage(B); };
    if (this.bview === 'big') {
      for (const k of Object.keys(BIZ_BIG)) {
        if (this.bonly && k !== this.bonly) continue;
        const L = this.big(k), own = this.owns(k);
        out.push({ id: 'big:' + k, name: L.name, desc: `${bizCap(L.label)}, ${L.district} · ★ ${L.q.toFixed(1)} · about ${bizN(L.cust)} ${BIZ_ECON[k].unit} a week · takes ${fmtMoney(L.rev)}, clears about ${fmtMoney(L.profit)}`, price: own ? 0 : L.ask, owned: own, ownedText: 'Yours', keepOpen: true, custom: buy(L) });
      }
      if (this.bonly) out.push({ id: 'close', name: 'Not today', desc: '', price: 0, btnText: 'Leave', custom: () => {} });
      else out.push({ id: 'back', name: '← Back', desc: 'This week\'s list', price: 0, btnText: 'Back', keepOpen: true, custom: () => { this.bview = 'list'; } });
      return out;
    }
    for (const L of this.list()) out.push({ id: 'L:' + L.key, name: L.name, desc: `${bizCap(L.label)}, ${L.district} · ★ ${L.q.toFixed(1)} · ${L.staff} staff · takes about ${fmtMoney(L.rev)} a week, clears about ${fmtMoney(L.profit)}`, price: L.ask, keepOpen: true, custom: buy(L) });
    out.push({ id: 'big', name: 'The big ones ▸', desc: 'Larkspur Motor Gallery, the Gilded Tide, the Coral Crown, Orbit Bowl, the Meridian', price: 0, btnText: 'See', keepOpen: true, custom: () => { this.bview = 'big'; } });
    out.push({ id: 'su', name: 'Start a company instead ▸', desc: 'An office in Cobalt Tower, and an idea of your own', price: 0, btnText: 'See', keepOpen: true, custom: () => this.officePanel() });
    return out;
  },
  officePanel() {
    if (Dating.ph) Dating.closePhone();
    HUD.openShop('custom', {
      title: 'Cobalt Tower · Offices',
      sub: () => `A floor of your own downtown: ${fmtMoney(BIZ.office)} a week, and the team, and what you spend on getting known. Put the start-up money in: it's the company's to spend until it earns. Most stall; some take off.`,
      items: () => {
        const out = [];
        for (const B of this.mySU()) out.push({ id: 'su:' + B.id, name: `${B.name} (yours) ▸`, desc: this.rowLine(B), price: 0, btnText: 'Open', keepOpen: true, custom: () => this.manage(B) });
        for (const id of Object.keys(BIZ_IDEAS)) {
          const I = BIZ_IDEAS[id];
          if (this.mySU().some(B => B.su.idea === id)) continue;
          const burn = I.team[1] * I.pay + BIZ.office + I.mkt[1];
          out.push({ id: 'start:' + id, name: `${I.name}: ${I.label}`, desc: `${bizCap(I.what)} · ${I.build} weeks to build · burns about ${fmtMoney(burn)} a week until it earns`, price: I.setup, keepOpen: true, custom: () => { const B = this.start(id); if (B) this.manage(B); else { Save.d.bank = Money.bank() + I.setup; HUD.closeShop(); } } });
        }
        return out.slice(0, 9);
      },
    });
  },
  reportPanel() {
    if (Dating.ph) Dating.closePhone();
    const R = this.S().last;
    if (!R) return;
    HUD.openShop('custom', {
      title: 'The weekly report',
      sub: `${R.day} at 9:00: ${bizSgn(R.total)} ${R.total >= 0 ? 'paid into' : 'taken out of'} your account${R.short > 0 ? ` (${fmtMoney(R.short)} of it you couldn't cover)` : ''}.`,
      items: () => R.rows.slice(0, 9).map(r => {
        const B = this.S().owned.find(q => q.id === r.id);
        return { id: 'r' + r.id, name: `${r.name}: ${bizSgn(r.profit)}`, desc: `${bizN(r.cust)} ${r.unit} · ${this.booksLine(r).replace(/^[\d,]+ · /, '')}${r.note ? ` · ${r.note}` : ''}`, price: 0, btnText: B ? 'Run' : 'Gone', ok: !!B, keepOpen: true, custom: () => { if (B) this.manage(B); } };
      }),
    });
  },
  allPanel() {
    if (Dating.ph) Dating.closePhone();
    HUD.openShop('custom', { title: 'Your businesses', sub: () => `This week so far ${bizSgn(this.weekSoFar())}. The books close ${this.when(this.S().next)}.`, items: () => this.S().owned.slice(0, 9).map(B => ({ id: 'b' + B.id, name: B.name, desc: this.rowLine(B), price: 0, btnText: 'Run', keepOpen: true, custom: () => this.manage(B) })) });
  },
  rowLine(B) {
    if (B.kind === 'startup') { const U = B.su; return `${bizCap(B.label)} · ${U.stage === 'build' ? `out ${this.when(U.live)}` : `${bizN(U.size)} ${this.unit(B)} a week`} · this week ${bizSgn(this.soFar(B))}${B.ev && !B.ev.mgrAt ? ' · needs you' : ''}`; }
    return `${bizCap(B.label)} · ★ ${B.rep.toFixed(1)} · this week ${bizSgn(this.soFar(B))}${B.ev && !B.ev.mgrAt ? ' · needs you' : ''}`;
  },
  weekSoFar() { return this.S().owned.filter(B => B.kind !== 'startup').reduce((a, B) => a + this.soFar(B), 0); },
  // ---------- the phone (I): a row under your contacts, and its own page ----------
  phoneRow(D, P, opt) {
    const S = this.S(), n = S.owned.length, need = S.owned.filter(B => B.ev && !B.ev.mgrAt).length;
    opt({ text: n ? 'Your businesses' : 'Business', fn: () => { P.view = 'biz'; D.renderPhone(); } }, n ? `${n} · this week ${bizSgn(this.weekSoFar())}${need ? ` · ${need} need${need > 1 ? '' : 's'} you` : ''}` : 'Buy a café, a club, a hotel... or start a company');
  },
  phoneView(D, P, add, opt) {
    const S = this.S(), close = fn => () => { D.closePhone(); fn(); };
    add('phH', 'Business');
    add('phDs', S.owned.length ? `This week so far ${bizSgn(this.weekSoFar())} · the books close ${this.when(S.next)}` : 'Nothing yet. Buy a place that\'s for sale, or start a company of your own.');
    const need = S.owned.filter(B => B.ev && !B.ev.mgrAt);
    for (const B of need.slice(0, 2)) opt({ text: `${B.name}: ${BIZ_EVENTS[B.ev.id].title(B, B.ev).toLowerCase()}`, fn: close(() => this.manage(B, 'ev')) }, `Needs you by ${this.when(B.ev.due)}`);
    const room = 10 - P.opts.length - (S.last ? 4 : 3);
    const L = S.owned;
    if (L.length <= room) for (const B of L) opt({ text: B.name, fn: close(() => this.manage(B)) }, this.rowLine(B));
    else { for (const B of L.slice(0, room - 1)) opt({ text: B.name, fn: close(() => this.manage(B)) }, this.rowLine(B)); opt({ text: `All ${L.length} ▸`, fn: close(() => this.allPanel()) }, 'The whole list'); }
    opt({ text: 'For sale ▸', fn: close(() => this.broker()) }, 'Harbor & Main Business Brokers: this week\'s list');
    opt({ text: 'Start a company ▸', fn: close(() => this.officePanel()) }, 'An office in Cobalt Tower, and an idea');
    if (S.last) opt({ text: 'The last weekly report', fn: close(() => this.reportPanel()) }, `${S.last.day}: ${bizSgn(S.last.total)}`);
    opt({ text: 'Back', fn: () => D.phBack() });
  },
  // ---------- on the map ----------
  blips() {
    const S = this.S(), out = [];
    for (const B of S.owned) {
      if (B.kind === 'startup') continue;
      const w = this.where(B);
      if (w) out.push({ x: w.x, z: w.z, glyph: '★', color: '#f2c14e', small: true, name: `${B.name} (yours)`, desc: `${bizCap(B.label)} · this week so far ${bizSgn(this.soFar(B))}${B.ev && !B.ev.mgrAt ? ' · needs you' : ''}` });
    }
    const su = this.mySU(), T = this.office();
    if (su.length && T) out.push({ x: T.x, z: T.z, glyph: '★', color: '#f2c14e', small: true, name: 'Your office, Cobalt Tower', desc: su.map(B => B.name).join(', ') });
    if (S.list) for (const L of S.list.items) if (d2(L.x, L.z, Player.x, Player.z) < 700 * 700) out.push({ x: L.x, z: L.z, glyph: '$', color: '#7fd8be', small: true, name: `For sale: ${L.name}`, desc: `${bizCap(L.label)} · asking ${fmtMoney(L.ask)}` });
    return out;
  },
  // ---------- each frame ----------
  update(dt) {
    if (Game.state !== 'play' || !Game.started) return;
    this.tT -= dt;
    if (this.tT > 0) return;
    this.tT = 0.5;
    const S = this.S();
    this.run(S, this.now());
    this.events(S);
    this.perks(S);
    this.build();
  },
  // ---------- what you see: the office doors on Cobalt Tower's south front, and the sign over them ----------
  build() {
    const T = City.places.tower;
    if (!T) return;
    if (!this.built) {
      this.built = true;
      const z = T.z + 19.02, pb = new PBRBuilder(), fr = _ic('#9aa2aa');
      pb.box(T.x - 1.75, T.x + 1.75, 0, 2.95, z, z + 0.06, _ic('#141a22'), [0.08, 0.5]);
      pb.box(T.x - 1.85, T.x + 1.85, 2.95, 3.1, z, z + 0.12, fr, [0.3, 0.9]);
      for (const x of [T.x - 1.8, T.x - 0.03, T.x + 1.74]) pb.box(x, x + 0.06, 0, 2.95, z + 0.06, z + 0.1, fr, [0.3, 0.9]);
      for (const x of [T.x - 0.35, T.x + 0.29]) pb.box(x, x + 0.06, 0.95, 1.25, z + 0.1, z + 0.16, fr, [0.3, 0.9]);
      const m = new THREE.Mesh(pb.build(), pbrMaterial({ key: 'bizdoor', mat: { envMapIntensity: 1.2 } }));
      m.receiveShadow = true; scene.add(m);
      this.signTex = canvasTex(1024, 256, () => {}, true, false);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.2), new THREE.MeshBasicMaterial({ map: this.signTex }));
      sign.position.set(T.x, 3.85, z + 0.08);
      scene.add(sign);
      this.signDirty = true;
    }
    // (the companies on it: yours, once you have one)
    const names = this.mySU().map(B => B.name.toUpperCase()).join('  ·  ');
    if (this.signDirty || names !== this.signNames) {
      this.signDirty = false; this.signNames = names;
      const g = this.signTex.image.getContext('2d');
      g.fillStyle = '#10161f'; g.fillRect(0, 0, 1024, 256);
      g.fillStyle = '#c9d6e6'; g.fillRect(0, 0, 1024, 8); g.fillRect(0, 248, 1024, 8);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#f2f4f8'; g.font = 'bold 84px sans-serif'; g.fillText('COBALT TOWER', 512, 92);
      g.fillStyle = '#9ec3ff'; g.font = 'bold 40px sans-serif'; g.fillText(names ? names.slice(0, 48) : 'OFFICES TO LET  ·  ENTRANCE', 512, 190);
      this.signTex.needsUpdate = true;
    }
  },
};
