// ============================================================
// Bodies: jointed people drawn with instancing, forward kinematics,
// layered procedural animation and Verlet ragdolls
// ============================================================
const SKIN = ['#f1c9a5', '#e0ac83', '#c68c62', '#a8714a', '#8a5a3b', '#5f3f2c'];
// what people actually wear: mostly black, white, grey and navy, some earth tones, a little colour
const SHIRT = ['#16171a', '#1d1e22', '#26272b', '#16171a', '#f2efe6', '#ebe8e1', '#f5f4f0', '#f2efe6', '#8a8d92', '#a5a7aa', '#5b5f66', '#3a3d42',
  '#1d2433', '#22304d', '#3a5578', '#6d8cb0', '#d8cdb8', '#b9a888', '#8a7558', '#4a5238', '#5a6148',
  '#7a1f2a', '#a8323a', '#c46a8a', '#d4892a', '#b8a03a', '#1f6f78', '#7a2a5a', '#e0b8a8', '#a8c4d8', '#2d4fa1', '#9a6a3a'];
// jeans in washes from raw indigo to light blue (and black); chinos in khaki, stone, olive, navy, grey
const DENIM = ['#1f2a40', '#26324a', '#2f3d5a', '#3a4d6e', '#4a5f80', '#5d7394', '#7189a8', '#26324a', '#3a4d6e', '#1c1d22', '#2a2b30', '#3d4046'];
const CHINOS = ['#b9ae96', '#c8b99a', '#a8987a', '#6b5a44', '#4b4a42', '#3a4232', '#2a2f3a', '#1d2433', '#1a1a1e', '#5b5f66', '#7a7d80', '#e6e0d4'];
const PANTS = ['#26324a', '#3a3f47', '#1f2329', '#6b5a44', '#2f4a6b', '#4b4a42', '#5a3a2a', '#b9ae96'];
const HAIR = ['#1b1612', '#3a2a1e', '#5a3d24', '#8a6a3a', '#c9a35a', '#6b6b6b', '#d9d4c8', '#7a2e1e'];
const SHOES = ['#1b1b1d', '#3a2a20', '#e8e6e0', '#5a5f66', '#2a2f3a', '#7a4a2a'];
const JACKETS = ['#1c1e24', '#2b3245', '#3b2a20', '#4a4f3a', '#5b5f66', '#6b5a44', '#232a3a', '#5a2a2a'];
const UNDER = ['#e9e7e1', '#c9ccd1', '#2a2b2f', '#7a8ea8', '#d9cfc0', '#e9e7e1'];
const BELTS = ['#2a1f17', '#151515', '#3b2a1e'];
const LOOK_PLAYER = { shirt: '#e8a33a', pants: '#23304a', skin: '#c68c62', hair: '#1b1612', shoes: '#e8e6e0', sole: '#f2f0ea', belt: '#2a1f17', long: false, vneck: false, jacket: false, beard: false, style: 1, height: 1.0, build: 1.05, fem: false,
  hairStyle: 'short', shoe: 'sneaker', glasses: false, hat: false, shorts: false, beardAmt: 0.3, eyes: '#3b2414', face: [0.15, -0.05, 0.35, 0.25, -0.3], shape: [0.15, 0, 0.55], bottomKind: 0, age: 0.06, phone: false, backpack: false, mood: 0.1, carry: null, tat: null, chain: 0, watch: 0, ears: 0,
  fade: 0, fadeSkin: false, beardStyle: 'stubble', hairDesign: 0 };
const LOOK_COP = { shirt: '#22325c', pants: '#1a2440', hair: '#141a2a', shoes: '#111214', sole: '#111214', belt: '#111214', long: true, jacket: false, beard: false, hat: true, style: 1, fem: false, cop: true, shoe: 'dress', glasses: false, shorts: false };
// fill in whatever a look leaves open (safe to run again on a finished look)
const EYES = ['#2a1a10', '#3b2414', '#4a2e1c', '#5a3a1e', '#6a5030', '#4a6a3a', '#4a6a8a', '#6a7a88'];
const SKIRTS = ['#1a1a1e', '#2a3a5a', '#7a1f2a', '#e8e2d4', '#4a5a3a', '#b8865a', '#5a2a4a', '#d8c0a0'];
const DRESSES = ['#141416', '#7a1a22', '#1f3a6a', '#e9e2d0', '#2f5a4a', '#c46a8a', '#d4a03a', '#5a3a6a', '#f2efe6'];
const TANKS = ['#f2efe6', '#141416', '#c46a8a', '#4a7ab8', '#d4892a', '#e0d6c2', '#3d5a3a', '#f5f4f0', '#16171a', '#8a8d92', '#e8d8c8'];
function fillLook(src) {
  const l = Object.assign({}, src || {});
  // (V231: somebody already made, one of the photo people: as they are)
  if (l.photo && PhotoPeople.wears(l)) return l;
  const named = !!src && src.arms !== undefined;   // story characters spell out their clothes
  // story characters always come out the same: their randomness is seeded from their description
  let seed = 0;
  if (named) for (const ch of JSON.stringify(src)) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
  const R = named ? mulberry32(seed) : src && src.seed !== undefined ? mulberry32(src.seed) : Math.random;
  const rand = (a, b) => a + (b - a) * R(), pick = arr => arr[Math.floor(R() * arr.length)];
  if (l.fem === undefined) l.fem = R() < 0.42;
  // skin: anywhere along the range (story characters keep their palette picks)
  if (!l.skin) {
    if (named) l.skin = pick(SKIN);
    else { const f = R() * (SKIN.length - 1), i0 = Math.min(SKIN.length - 2, Math.floor(f)); l.skin = '#' + _lookCol.set(SKIN[i0]).lerp(_lookGrey.set(SKIN[i0 + 1]), f - i0).getHexString(); l.skinT = f / (SKIN.length - 1); }
  }
  const si0 = SKIN.indexOf(l.skin);
  const dark = l.skinT !== undefined ? l.skinT : si0 >= 0 ? si0 / (SKIN.length - 1) : skinDarkness(l.skin);
  const si = Math.round(dark * (SKIN.length - 1));
  // what people wear follows what they can spend (never their skin or their hair): more tailoring and dresses
  // where the money is, more hoodies and backpacks where it isn't
  const wl = l.wealth !== undefined ? l.wealth : 1;
  if (l.jacket === undefined) l.jacket = !named && !l.cop && R() < (l.fem ? 0.12 : 0.16) * (wl === 2 ? 1.8 : wl === 0 ? 0.55 : 1);
  if (l.jacket && !l.jacketCol) { l.jacketCol = pick(JACKETS); if (!src || !src.shirt) l.shirt = pick(UNDER); }
  // a dress or a skirt for some women
  if (l.fem && !named && !l.cop && l.skirt === undefined) {
    const r = R();
    if (r < (wl === 2 ? 0.3 : 0.2) && !l.jacket) { l.dress = true; l.skirt = pick(['mini', 'knee', 'knee', 'midi']); l.shirt = l.shirt || pick(DRESSES); l.topKind = R() < 0.4 ? 3 : 2; l.sleeve = pick([-0.12, -0.12, 0.22]); l.neck = pick([0.3, 2.35, 1.3]); l.hemY = 0.9; l.pantLen = -1; l.skirtKind = l.topKind; }
    else if (r < 0.38) { l.skirt = pick(['mini', 'knee', 'midi']); l.skirtCol = pick(SKIRTS); l.pantLen = -1; l.hemY = 1.0; }
    else l.skirt = null;
  }
  if (!l.shirt) l.shirt = pick(SHIRT);
  if (!l.pants) l.pants = pick(PANTS);
  if (!l.hair) {
    if (named) l.hair = dark > 0.6 ? pick(['#1b1612', '#1b1612', '#2a1e16', '#3a2a1e']) : pick(HAIR);
    else {
      // natural colours, mostly black and dark brown; fair hair only with fair skin; a few dyed
      const r = R();
      l.hair = dark > 0.5 ? pick(['#141110', '#1b1612', '#1b1612', '#2a1e16', '#3a2a1e'])
        : dark > 0.25 ? pick(['#141110', '#1b1612', '#2a1e16', '#3a2a1e', '#3a2a1e', '#4a3322', '#5a3d24'])
        : pick(['#1b1612', '#2a1e16', '#3a2a1e', '#4a3322', '#5a3d24', '#6b4a2c', '#8a6a3a', '#a8844a', '#c9a35a', '#d8b878', '#7a2e1e', '#5a2416']);
      if (r < 0.04) l.hair = pick(['#e0dccf', '#d89aa8', '#4a1420', '#2a1e3a', '#c86a3a']);
    }
  }
  if (!l.shoes) l.shoes = pick(SHOES);
  if (!l.sole) l.sole = l.shoes === '#e8e6e0' ? '#f2f0ea' : pick(['#f2f0ea', '#1a1a1a', '#1a1a1a', '#8a6a44']);
  if (!l.belt) l.belt = pick(BELTS);
  if (l.long === undefined) l.long = l.arms !== undefined ? l.arms === l.shirt : R() < 0.3;
  if (l.vneck === undefined) l.vneck = !l.long && R() < 0.3;
  if (l.style === undefined) { const r = R(); l.style = l.fem ? (r < 0.25 ? 1 : r < 0.75 ? 2 : 3) : (r < 0.1 ? 0 : 1); }
  if (l.beard === undefined) l.beard = !l.fem && !named && R() < 0.22;
  if (!l.height) l.height = (l.fem ? 0.95 : 1.0) * rand(0.95, 1.05);
  if (!l.build) l.build = rand(0.94, 1.12);
  // ---- the realistic bodies: shape, face, eyes, hair, clothes ----
  if (!l.shape) {
    const b = l.build;
    l.shape = [clamp((b - 1) / 0.12, 0, 1) * rand(0.7, 1.4), clamp((1 - b) / 0.06, 0, 1) * rand(0.5, 1.1), l.fem ? rand(-0.3, 0.45) : rand(-0.2, 0.95)];
  }
  if (!l.face) {
    const a = clamp(-0.33 + dark * 1.0 + rand(-0.25, 0.25), -0.45, 0.85);
    const bb = si <= 2 ? rand(-0.33, 0.65) : rand(-0.33, 0.12);
    l.face = [a, bb, rand(-1, 1)];
  }
  if (!l.eyes) l.eyes = dark > 0.5 ? pick(EYES.slice(0, 3)) : pick(EYES);
  if (!l.hairStyle) {
    const r = R();
    if (l.fem) l.hairStyle = l.style === 3 ? (r < 0.6 ? 'ponytail' : 'bun') : l.style === 1 ? (r < 0.5 ? 'pixie' : 'bob') : (dark > 0.6 && r < 0.3 ? 'afro' : dark > 0.45 && r < 0.45 ? 'curly' : r < 0.5 ? 'long' : r < 0.68 ? 'wavy' : r < 0.78 ? 'curly' : 'bob');
    else l.hairStyle = l.style === 0 ? (r < 0.4 ? 'bald' : 'buzz') : (dark > 0.6 && r < 0.3 ? 'afro' : dark > 0.45 && r < 0.42 ? 'curly' : r < 0.55 ? 'short' : r < 0.75 ? 'medium' : r < 0.85 ? 'curly' : 'buzz');
  }
  if (l.beardAmt === undefined) l.beardAmt = l.fem ? 0 : l.beard ? rand(0.7, 1.0) : (R() < 0.45 ? rand(0.12, 0.35) : 0.04);
  if (!l.shoe) l.shoe = l.cop ? 'dress' : l.jacket ? pick(['dress', 'boot', 'sneaker']) : l.fem ? pick(['sneaker', 'sneaker', 'flat', 'flat', 'boot']) : pick(['sneaker', 'sneaker', 'sneaker', 'boot', 'dress']);
  if (l.shoe === 'flat' && !l.fem) l.shoe = 'sneaker';
  // tops: tees, tanks, polos and shirts; trousers, jeans, shorts
  const given = src || {};   // a caller's own choice of top wins over the random one
  if (!named && !l.cop && l.topKind === undefined && !l.jacket && given.sleeve === undefined && given.neck === undefined && given.hemY === undefined && !given.collar) {
    const r = R();
    if (r < 0.14) { l.sleeve = -0.12; l.neck = l.fem ? 2.3 : 0.25; l.shirt = src && src.shirt ? l.shirt : pick(TANKS); }
    else if (r < 0.26) { l.collar = true; l.neck = 3.08; l.topKind = 1; }
    else if (r < 0.34 && l.fem) { l.topKind = 3; l.neck = 2.3; }
    else if (r < (wl === 0 ? 0.52 : wl === 2 ? 0.37 : 0.43) && l.fem !== undefined) {
      // a hoodie: long sleeves, a hood lying down, a kangaroo pocket
      l.hoodie = true; l.topKind = 2; l.sleeve = 1.02; l.long = true; l.neck = 0.06; l.hemY = 0.9; l.pattern = 6;
      if (!(src && src.shirt)) l.shirt = pick(['#3a3d42', '#16171a', '#1d2c4a', '#5a1a24', '#4a5238', '#8a8f96', '#2a4a6a', '#c9b896', '#6b3a5a']);
    }
  }
  if (l.shorts === undefined) l.shorts = !named && !l.cop && !l.skirt && !l.jacket && R() < (l.fem ? 0.2 : 0.26);
  if (l.bottomKind === undefined) l.bottomKind = l.cop ? 1 : l.shorts ? pick([0, 1, 1]) : pick([0, 0, 0, 1, 1, 2]);
  if (l.bottomKind === 2 && l.pantLen === undefined && !l.shorts) l.pants = pick(['#1a1a1e', '#2a2b30', '#3a3f47', '#1f2329']);
  // sunglasses: plenty on a sunny day, hardly anyone after dark
  if (l.glasses === undefined) { const hr = typeof Time !== 'undefined' ? Time.hour : 12; l.glasses = !named && !l.cop && R() < (hr > 8.5 && hr < 18.5 ? 0.22 : 0.04); }
  if (l.mood === undefined) l.mood = l.cop ? 0 : R() < 0.6 ? rand(0.02, 0.3) : 0;
  if (l.phone === undefined) l.phone = !named && !l.cop && R() < 0.16;
  if (l.hat === undefined && !named && !l.cop) {
    // ball caps on some men, knit beanies on a few people, straw sun hats on some women
    const r = R();
    if (!l.fem && r < 0.1) { l.hat = 'cap'; l.hatCol = pick(['#1a1a1e', '#f2efe6', '#2a3a5a', '#7a1f2a', '#3d5a3a', '#c8a050']); }
    else if (r > 0.96) { l.hat = 'beanie'; l.hatCol = pick(['#1a1a1e', '#3a3d42', '#7a1f2a', '#2a3a5a', '#b88a2a', '#e6e0d4', '#3d5a3a', '#c46a5a']); }
    else if (l.fem && r < 0.05 && !l.hoodie) { l.hat = 'sunhat'; l.hatCol = pick(['#d8c49a', '#cdb486', '#e6d6b0', '#c9ad7a', '#2a2622']); }
    else l.hat = false;
  }
  // (drawn last, so story characters' earlier picks stay as they were)
  if (l.backpack === undefined) l.backpack = !named && !l.cop && !l.jacket && !l.dress && R() < (wl === 2 ? 0.07 : 0.12);
  // something in hand: an iced coffee, or a shopping bag (then no phone in that hand)
  if (l.carry === undefined) { const r = named || l.cop ? 1 : R(); l.carry = r < (wl === 2 ? 0.12 : 0.08) ? 'cup' : r < (wl === 2 ? 0.24 : 0.14) ? 'bag' : null; }
  if (l.carry === 'bag') { l.phone = false; if (!l.bagCol || l.backpack) l.bagCol = pick(['#b8956a', '#a8845a', '#f2efe6', '#141414', '#c46a8a', '#2a4a6a', '#7a1a22']); }
  // shorts that hang loose round the thigh (the rest are fitted)
  if (l.looseShorts === undefined) l.looseShorts = l.shorts && l.bottomKind !== 2 && (l.cop || R() < (l.fem ? 0.4 : 0.9));
  // long trousers that hang straight below the knee (the rest are slim cuts and leggings)
  if (l.straight === undefined) l.straight = !l.skirt && !l.dress && !l.shorts && l.bottomKind !== 2 && !(l.pantLen < 0.9) && (l.cop || R() < (l.fem ? 0.35 : 0.8));
  if (l.backpack && !l.bagCol) l.bagCol = pick(['#16171a', '#1d2433', '#3a3d42', '#4a5238', '#7a2222', '#b5a27a', '#2a4a6a', '#5a3a5a']);
  // two more face shapes, and age: most people are young adults, some middle-aged, a few in their sixties
  if (l.face.length < 5) l.face = [l.face[0], l.face[1], l.face[2] || 0, rand(-1, 1), rand(-1, 1)];
  if (l.age === undefined) {
    const r = R();
    l.age = named ? 0 : r < 0.55 ? rand(0, 0.15) : r < 0.86 || l.cop ? rand(0.2, 0.55) : rand(0.6, 1.0);
    if (l.age > 0.4 && !(src && src.shape)) l.shape = [l.shape[0] + rand(0, 0.35) * l.age, l.shape[1], l.shape[2] * (1 - 0.5 * l.age)];
    // greying hair (some women colour theirs), thinning on some men, shorter cuts
    if (l.age > 0.45 && !(src && src.hair) && (!l.fem || R() < 0.55)) {
      const k = smooth01((l.age - 0.45) / 0.5) * rand(0.55, 1);
      l.hair = '#' + _lookCol.set(l.hair).lerp(_lookGrey.set(pick(['#8f8a84', '#aaa59d', '#cfcac2'])), k).getHexString();
    }
    if (!(src && src.hairStyle)) {
      if (!l.fem && l.age > 0.6 && R() < 0.4) l.hairStyle = R() < 0.5 ? 'bald' : 'buzz';
      else if (l.fem && l.age > 0.55 && (l.hairStyle === 'long' || l.hairStyle === 'wavy') && R() < 0.6) l.hairStyle = pick(['bob', 'bun', 'pixie']);
    }
  }
  // everyday cloth: jeans in denim washes, chinos in their colours; checked shirts, striped and printed tees
  if (!named && !l.cop) {
    // make-up: none on some women, light on most, a bold lip on a few
    if (l.fem && l.makeup === undefined) l.makeup = R() < 0.25 ? 0.05 : rand(0.2, 0.6);
    if (l.fem && !l.lips) l.lips = R() < 0.15 ? pick(['#8a1f2a', '#a8323a', '#7a2a3a', '#b8505a']) : pick(['#9a4a4e', '#a85a5a', '#8a4a4a', '#b0686a', '#9a5a5a']);
    if (!(src && src.pants) && l.bottomKind !== 2) l.pants = pick(l.bottomKind === 0 ? DENIM : CHINOS);
    if (l.pattern === undefined && !(src && src.shirt)) {
      const r = R();
      if (l.collar && !l.jacket) {
        if (r < 0.35) { l.pattern = 3; l.accent = pick(['#16171a', '#1d2433', '#2a3a2a', '#f2efe6', '#7a1f2a', '#3a3d42']); if (l.accent === l.shirt) l.accent = '#16171a'; }
        else if (r < 0.5) { l.pattern = 2; l.shirt = pick(['#f2efe6', '#e8eef5', '#dfe7f0']); l.accent = pick(['#3a5578', '#7a8ea8', '#8a8d92']); }
      } else if (!l.hoodie && !l.dress && !l.jacket && l.topKind !== 3 && !(l.sleeve < 0)) {
        if (r < 0.08) { l.pattern = 1; l.shirt = pick(['#f2efe6', '#f2efe6', '#1d2433', '#16171a', '#7a1f2a']); l.accent = l.shirt === '#f2efe6' ? pick(['#1d2433', '#16171a', '#7a1f2a']) : '#f2efe6'; }
        else if (r < 0.17) { l.pattern = 5; l.accent = pick(['#f2efe6', '#16171a', '#c0392b', '#d4a03a', '#4a7ab8']); if (l.accent === l.shirt) l.accent = l.shirt === '#16171a' ? '#f2efe6' : '#16171a'; }
      }
    }
  }
  // tattoos: about a third of grown-ups have some they show (more in their twenties to forties, fewer later on);
  // story characters and the police keep their own looks (drawn last, so nothing above changes for anyone)
  if (l.tat === undefined) l.tat = named || l.cop ? null : pickTattoos(R, l);
  // jewellery: a watch on a good many, a chain on some, earrings on most women (07f_jewels.js); story characters
  // wear only what they're given (drawn after the ink, so nothing above changes)
  if (l.chain === undefined && l.watch === undefined && l.ears === undefined) {
    if (!named) Object.assign(l, pickJewels(R, l));
  }
  // the cut (V48): the newer cuts for some, fades on a good share of men's short cuts, a beard style from what's
  // there (drawn last, so nothing above changes for anyone)
  if (l.fade === undefined && !named) Object.assign(l, pickCut(R, l, dark, src));
  // clothes (V49): most people's are clean; some have had a long day, more of them sweating on a hot afternoon
  // (drawn last, so nothing above changes for anyone)
  if (l.grime === undefined && l.sweat === undefined && l.stains === undefined && !named && !l.cop) {
    const r = R(), hr = typeof Time !== 'undefined' ? Time.hour : 12, hot = hr > 11 && hr < 18;
    if (r < 0.06) { l.grime = rand(0.08, 0.3); l.dirtSeed = R(); }
    else if (r < 0.1) { l.stains = rand(0.17, 0.4); l.dirtSeed = R(); }
    else if (r < (hot ? 0.19 : 0.12) && !l.jacket) { l.sweat = rand(0.2, 0.55); l.dirtSeed = R(); }
  }
  // curves (V57): a woman's figure, from slim to full (mostly in between); its own draw, so nothing above changes
  if (l.curvy === undefined) {
    const u = !l.fem || named || l.cop ? 0 : src && src.seed !== undefined ? mulberry32((src.seed ^ 0x9e3779b9) >>> 0)() : Math.random();
    l.curvy = +(u * u * 0.55).toFixed(3);
  }
  // (V231) an ordinary passer-by nobody asked any clothes of: one of the photo people (07h_photo.js)
  PhotoPeople.roll(l, src);
  return l;
}
// cuts a fade goes with
const FADE_OK = new Set(['short', 'buzz', 'crop', 'quiff', 'slick', 'sidepart', 'waves', 'curly', 'afro', 'cornrows', 'medium', 'manbun', 'pixie']);
function pickCut(R, l, dark, src) {
  const o = {}, age = l.age || 0;
  if (!(src && src.hairStyle) && !l.cop) {
    const r = R(), hs = l.hairStyle;
    if (!l.fem) {
      if (hs === 'short' || hs === 'medium') {
        if (r < 0.2) o.hairStyle = 'crop'; else if (r < 0.3) o.hairStyle = 'sidepart'; else if (r < 0.36) o.hairStyle = 'quiff';
        else if (r < 0.41) o.hairStyle = 'slick'; else if (r < 0.44 && age < 0.4) o.hairStyle = 'manbun'; else if (r < 0.48 && age < 0.5) o.hairStyle = 'long';
      } else if ((hs === 'buzz' || hs === 'curly' || hs === 'afro') && dark > 0.45) {
        if (r < 0.22) o.hairStyle = 'waves'; else if (r < 0.32 && age < 0.45) o.hairStyle = 'locs'; else if (r < 0.4 && age < 0.4) o.hairStyle = 'cornrows';
      }
    } else if (dark > 0.5 && (hs === 'afro' || hs === 'curly' || hs === 'long' || hs === 'wavy')) {
      if (r < 0.28) o.hairStyle = 'braids'; else if (r < 0.36) o.hairStyle = 'locs'; else if (r < 0.44) o.hairStyle = 'puff'; else if (r < 0.48 && age < 0.4) o.hairStyle = 'cornrows';
    } else if (hs === 'long' || hs === 'wavy') {
      if (r < 0.18) o.hairStyle = 'bangs'; else if (r < 0.34) o.hairStyle = 'lob';
    } else if (hs === 'bob' && r < 0.3) o.hairStyle = 'lob';
    else if (hs === 'pixie' && r < 0.08 && age < 0.4) o.hairStyle = 'buzz';
  }
  const hs = o.hairStyle || l.hairStyle;
  const fadeIt = FADE_OK.has(hs) && (l.fem ? R() < 0.12 : R() < (age < 0.3 ? 0.55 : age < 0.6 ? 0.32 : 0.12));
  if (fadeIt) {
    const r = R();
    o.fade = r < 0.22 ? 1 : r < 0.5 ? 2 : r < 0.82 ? 3 : 4; o.fadeSkin = R() < 0.4;
    o.lineup = R() < 0.6 ? 0.5 + R() * 0.5 : 0.1 + R() * 0.3;
    if (R() < 0.06) o.hairDesign = R() < 0.5 ? 1 : 2;
  } else o.fade = 0;
  if (!l.fem) {
    if (l.beard) {
      const r = R();
      o.beardStyle = r < 0.42 ? 'full' : r < 0.78 ? 'short' : r < 0.9 ? 'goatee' : r < 0.95 ? 'moustache' : 'chinstrap';
      if (o.beardStyle === 'goatee' || o.beardStyle === 'moustache') o.beardAmt = Math.max(l.beardAmt || 0, 0.85);
    } else o.beardStyle = (l.beardAmt || 0) > 0.1 ? 'stubble' : 'clean';
  }
  return o;
}
// what ink someone has, as Tattoos.pack (07e_tattoos.js) reads it: [the +x arm, the other arm, the rest, how
// faded, the chest, the upper back]. An arm: sleeve * 100 + upper-arm piece * 10 + forearm piece. The rest: the
// neck, the backs of the hands and the calves, in TAT.F's fields.
function pickTattoos(R, l) {
  const age = l.age || 0;
  if (R() > (age < 0.15 ? 0.36 : age < 0.6 ? 0.4 : 0.16)) return null;
  const pick = n => 1 + Math.floor(R() * n), arm = () => (R() < 0.5 ? 0 : 1);
  const hand = () => [1, 2, 4, 5, 6, 7, 8, 9, 10, 11][Math.floor(R() * 10)];
  const calf = z => TAT.set(z, R() < 0.5 ? 'legA' : 'legB', pick(8));
  const t = [0, 0, 0, 0, 0, 0], r = R();
  let z = 0;
  if (r < (l.fem ? 0.14 : 0.26)) {
    // a full sleeve, on both arms for some, and the backs of the hands done to match on a few
    const a = arm(); t[a] = pick(4) * 100;
    if (R() < 0.3) t[1 - a] = pick(4) * 100;
    if (R() < 0.3) z = TAT.set(TAT.set(z, 'hand', hand()), 'hands', t[1 - a] ? 3 : a ? 2 : 1);
  } else if (r < 0.72) {
    // a piece on a forearm (and the upper arm above it on some), now and then one on the other arm too
    const a = arm(); t[a] = pick(8);
    if (R() < 0.3) t[a] += pick(8) * 10;
    if (R() < 0.22) t[1 - a] = R() < 0.5 ? pick(8) : pick(8) * 10;
  } else if (r < 0.86) z = calf(z);
  else {
    // the neck
    z = TAT.set(z, 'neck', pick(12));
    if (R() < 0.5) t[arm()] = pick(8);
  }
  if (!TAT.get(z, 'neck') && R() < 0.08) z = TAT.set(z, 'neck', pick(12));
  if (!TAT.get(z, 'legA') && !TAT.get(z, 'legB') && R() < 0.1) z = calf(z);
  t[2] = z;
  // the chest and the upper back (seen at the beach and the pools): more often on men
  if (R() < (l.fem ? 0.04 : 0.12)) t[4] = 1 + Math.floor(R() * 4);
  if (R() < (l.fem ? 0.08 : 0.1)) t[5] = 1 + Math.floor(R() * 8);
  // how old the ink is: faded toward blue-grey on older people
  t[3] = clamp(age * 0.9 + R() * 0.25, 0, 1);
  return t;
}
const _lookCol = new THREE.Color(), _lookGrey = new THREE.Color();
// how dark a skin colour is, 0 (the palette's fairest) to 1 (its darkest), for colours not on the palette
function skinDarkness(hex) {
  const c = _lookCol.set(hex), lum = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return clamp((0.632 - lum) / 0.57, 0, 1);
}
const randomLook = () => fillLook(null);

// ---------- segments ----------
// 0 pelvis 1 torso 2 head (3, 4 copies of the head) | 5/6 upper arm L/R 7/8 forearm 9/10 hand | 11/12 thigh 13/14 shin 15/16 foot
const NSEG = 17;
// joints (also the ragdoll particles)
const J_HEAD = 0, J_NECK = 1, J_SHL = 2, J_SHR = 3, J_ELL = 4, J_ELR = 5, J_WRL = 6, J_WRR = 7, J_PEL = 8, J_HIL = 9, J_HIR = 10, J_KNL = 11, J_KNR = 12, J_ANL = 13, J_ANR = 14;
const NJ = 15;

// the skinned meshes, their materials and the crowd manager (Humans) are in 07_humanparts.js


// ---------- pose: a flat set of joint angles (radians) ----------
// signs: flexion (Fl) negative swings a limb forward; elbows bend with negative eFl, knees with positive kFl.
// aAb / lAb: limb out to the side; aYw: arm swung inward across the chest.
function newPose() {
  return {
    hipY: 0.96, ground: 1, hipX: 0, hipZ: 0, bodyPitch: 0, bodyRoll: 0,
    pY: 0, pX: 0, pZ: 0, sY: 0, sX: 0, sZ: 0, nY: 0, nX: 0, nZ: 0,
    aFl0: 0.02, aAb0: 0.09, aYw0: 0, eFl0: -0.16, wr0: 0, aFl1: 0.02, aAb1: 0.09, aYw1: 0, eFl1: -0.16, wr1: 0,
    tw0: 0, tw1: 0,   // forearm twist: + turns the palm up
    lFl0: 0, lAb0: 0.03, lYw0: 0, kFl0: 0.04, fFl0: 0, lFl1: 0, lAb1: 0.03, lYw1: 0, kFl1: 0.04, fFl1: 0,
  };
}
const POSE_KEYS = Object.keys(newPose());
const ARM_KEYS = ['aFl0', 'aAb0', 'aYw0', 'eFl0', 'wr0', 'tw0', 'aFl1', 'aAb1', 'aYw1', 'eFl1', 'wr1', 'tw1'];
const LEG_KEYS = ['lFl0', 'lAb0', 'lYw0', 'kFl0', 'fFl0', 'lFl1', 'lAb1', 'lYw1', 'kFl1', 'fFl1'];
const UPPER_KEYS = ['sY', 'sX', 'sZ', 'nY', 'nX', 'nZ', ...ARM_KEYS];
const AK = [['aFl0', 'aAb0', 'aYw0', 'eFl0', 'wr0', 'tw0'], ['aFl1', 'aAb1', 'aYw1', 'eFl1', 'wr1', 'tw1']];
const LK = [['lFl0', 'lAb0', 'lYw0', 'kFl0', 'fFl0'], ['lFl1', 'lAb1', 'lYw1', 'kFl1', 'fFl1']];
const mkPose = o => Object.assign(newPose(), o);
function poseCopy(d, s) { for (const k of POSE_KEYS) d[k] = s[k]; return d; }
function poseMix(d, s, t, keys = POSE_KEYS) { if (t <= 0) return d; for (const k of keys) d[k] += (s[k] - d[k]) * t; return d; }
function poseLerp(d, a, b, t) { for (const k of POSE_KEYS) d[k] = a[k] + (b[k] - a[k]) * t; return d; }

const POSES = {
  guard: mkPose({ pY: -0.3, sY: 0.22, sX: 0.1, nY: 0.08, nX: 0.1, aFl0: -0.95, aAb0: 0.2, aYw0: 0.38, eFl0: -2.05, aFl1: -0.72, aAb1: 0.26, aYw1: 0.48, eFl1: -2.35, lFl0: -0.3, lAb0: 0.07, kFl0: 0.36, lFl1: 0.2, lAb1: 0.1, kFl1: 0.42, lYw1: 0.3 }),
  block: mkPose({ sX: 0.2, nX: 0.28, aFl0: -1.35, aAb0: 0.22, aYw0: 0.62, eFl0: -2.45, aFl1: -1.3, aAb1: 0.22, aYw1: 0.62, eFl1: -2.45 }),
  hands: mkPose({ aFl0: -2.35, aAb0: 0.55, aYw0: 0.1, eFl0: -1.35, aFl1: -2.35, aAb1: 0.55, aYw1: 0.1, eFl1: -1.35 }),
  cower: mkPose({ sX: 0.35, nX: 0.4, aFl0: -2.2, aAb0: 0.7, aYw0: 0.75, eFl0: -2.2, aFl1: -2.2, aAb1: 0.7, aYw1: 0.75, eFl1: -2.2 }),
  reach: mkPose({ sX: 0.12, aFl0: -1.25, aAb0: 0.05, aYw0: 0.12, eFl0: -0.3, aFl1: -1.25, aAb1: 0.05, aYw1: 0.12, eFl1: -0.3 }),
  seat: mkPose({ ground: 0, hipY: 0, bodyPitch: -0.22, sX: 0.06, nX: 0.16, lFl0: -1.3, lAb0: 0.12, kFl0: 1.25, fFl0: 0.2, lFl1: -1.32, lAb1: 0.06, kFl1: 1.3, fFl1: 0.2, aFl0: -1.02, aAb0: 0.24, aYw0: 0.32, eFl0: -0.68, aFl1: -1.02, aAb1: 0.24, aYw1: 0.32, eFl1: -0.68 }),
  air: mkPose({ ground: 0, lFl0: -0.75, kFl0: 1.1, lFl1: -0.35, kFl1: 0.8, aFl0: -0.5, aAb0: 0.45, aFl1: -0.3, aAb1: 0.45, eFl0: -0.6, eFl1: -0.6, fFl0: 0.3, fFl1: 0.3 }),
  lieBack: mkPose({ ground: 0, hipY: 0.12, bodyPitch: -1.5708, aAb0: 0.42, aAb1: 0.38, aFl0: 0.12, aFl1: 0.05, eFl0: -0.35, eFl1: -0.25, nX: -0.12, nY: 0.25, kFl0: 0.12, kFl1: 0.28, lAb0: 0.1, lAb1: 0.12, lFl1: -0.15, fFl0: 0.55, fFl1: 0.5 }),
  slump: mkPose({ nX: 0.95, nZ: 0.45, nY: -0.3, sX: 0.42, sZ: 0.12, aFl0: -0.25, aFl1: -0.35, aAb0: 0.15, aAb1: 0.2, eFl0: -0.35, eFl1: -0.5 }),
  // standing about: hands in the pockets, clasped behind the back, on the hips (fitted in tools/mh)
  pockets: mkPose({ aFl0: 0.343, aAb0: -0.033, aYw0: 0.621, eFl0: -1.215, wr0: 0.679, tw0: -0.413, aFl1: 0.343, aAb1: -0.033, aYw1: 0.621, eFl1: -1.215, wr1: 0.679, tw1: -0.413 }),
  behind: mkPose({ aFl0: 0.225, aAb0: -0.458, aYw0: 1.221, eFl0: -1.008, wr0: -0.021, tw0: 0.008, aFl1: 0.24, aAb1: -0.44, aYw1: 1.2, eFl1: -1.0, wr1: 0, tw1: 0 }),
  hips: mkPose({ aFl0: 0.602, aAb0: -0.017, aYw0: 1.162, eFl0: -1.549, wr0: 1.212, tw0: 1.326, aFl1: 0.602, aAb1: -0.017, aYw1: 1.162, eFl1: -1.549, wr1: 1.212, tw1: 1.326 }),
  // arms folded, the left forearm over the right, each hand by the other elbow
  folded: mkPose({ aFl0: -0.27, aAb0: 0.26, aYw0: 1.14, eFl0: -1.28, wr0: -0.54, tw0: -0.86, aFl1: -0.17, aAb1: 0.235, aYw1: 1.27, eFl1: -1.58, wr1: -0.34, tw1: -0.37 }),
  // sitting on a bench: leaning back a little, feet on the ground, hands resting on the thighs
  bench: mkPose({ ground: 0, hipY: 0.5, bodyPitch: -0.18, sX: 0.08, nX: 0.06, lFl0: -1.34, lAb0: 0.1, lYw0: 0.06, kFl0: 1.52, fFl0: 0.12, lFl1: -1.26, lAb1: 0.07, lYw1: -0.04, kFl1: 1.4, fFl1: 0.16, aFl0: -0.55, aAb0: 0.13, aYw0: 0.3, eFl0: -0.92, aFl1: -0.5, aAb1: 0.13, aYw1: 0.28, eFl1: -0.98 }),
  lieFront: mkPose({ ground: 0, hipY: 0.12, bodyPitch: 1.5708, aFl0: -0.4, aFl1: -0.3, aAb0: 0.55, aAb1: 0.6, eFl0: -1.9, eFl1: -1.7, nX: -0.3, nY: 0.7, lAb0: 0.08, lAb1: 0.12, kFl1: 0.25, fFl0: 1.3, fFl1: 1.2 }),
};
// keyframed clips (full-body)
const CLIPS = {
  getupBack: { dur: 1.9, keys: [
    [0, POSES.lieBack],
    [0.42, mkPose({ ground: 0, hipY: 0.13, bodyPitch: -0.32, sX: 0.2, nX: 0.1, lFl0: -1.22, lFl1: -1.22, kFl0: 0.1, kFl1: 0.18, aFl0: 0.55, aFl1: 0.55, aAb0: 0.3, aAb1: 0.3, eFl0: -0.2, eFl1: -0.2, fFl0: 0.4, fFl1: 0.4 })],
    [0.92, mkPose({ ground: 0, hipY: 0.16, bodyPitch: 0.38, sX: 0.28, lFl0: -2.65, lFl1: -2.4, kFl0: 2.5, kFl1: 2.3, fFl0: 0.15, fFl1: 0.15, aFl0: -1.25, aFl1: -0.95, eFl0: -0.4, eFl1: -0.55 })],
    [1.4, mkPose({ ground: 1, bodyPitch: 0.55, sX: 0.2, lFl0: -1.9, lFl1: -1.7, kFl0: 2.2, kFl1: 2.0, fFl0: 0.1, fFl1: 0.1, aFl0: -0.9, aFl1: -0.8, eFl0: -0.5, eFl1: -0.5 })],
    [1.9, newPose()],
  ] },
  getupFront: { dur: 1.75, keys: [
    [0, POSES.lieFront],
    [0.4, mkPose({ ground: 0, hipY: 0.2, bodyPitch: 1.12, sX: -0.18, nX: -0.45, aFl0: -1.4, aFl1: -1.4, aAb0: 0.28, aAb1: 0.28, eFl0: -0.2, eFl1: -0.2, lFl0: 0.45, lFl1: 0.45, fFl0: 1.1, fFl1: 1.1 })],
    [0.85, mkPose({ ground: 0, hipY: 0.55, bodyPitch: 1.22, nX: -0.55, aFl0: -1.2, aFl1: -1.2, aAb0: 0.18, aAb1: 0.18, eFl0: -0.1, eFl1: -0.1, lFl0: -1.17, lFl1: -1.2, kFl0: 1.6, kFl1: 1.62, fFl0: 0.7, fFl1: 0.7 })],
    [1.28, mkPose({ ground: 1, bodyPitch: 0.62, sX: 0.1, lFl0: -2.0, lFl1: -1.55, kFl0: 2.2, kFl1: 1.65, fFl0: 0.1, fFl1: 0.1, aFl0: -0.8, aFl1: -0.6, eFl0: -0.45, eFl1: -0.45 })],
    [1.75, newPose()],
  ] },
};
const _cp = newPose();
function clipPose(clip, t) {
  const K = clip.keys;
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1];
  const u = smooth01((t - a[0]) / (b[0] - a[0]));
  return poseLerp(_cp, a[1], b[1], u);
}
// attacks: `strike` is the pose at the moment of impact, `wind` an optional anticipation pose
const ATTACKS = {
  jab: { dur: 0.34, hit: 0.11, cancel: 0.2, reach: 1.22, close: 0.84, dmg: 11, push: 1.3, kind: 'head', side: 0, strike: { aFl0: -1.56, aAb0: 0.03, aYw0: 0.1, eFl0: -0.05, pY: -0.44, sY: 0.04, sX: 0.12, nX: 0.12 } },
  cross: { dur: 0.42, hit: 0.15, cancel: 0.25, reach: 1.3, close: 0.82, dmg: 16, push: 2.0, kind: 'head', side: 1, strike: { aFl1: -1.54, aAb1: -0.02, aYw1: 0.32, eFl1: -0.04, pY: 0.32, sY: 0.34, sX: 0.15, nY: -0.1, lFl1: 0.32, kFl1: 0.18, lYw1: 0.6, lFl0: -0.34, kFl0: 0.5, aFl0: -0.85, eFl0: -2.25 } },
  hook: { dur: 0.48, hit: 0.19, cancel: 0.3, reach: 1.15, close: 0.76, dmg: 20, push: 1.8, kind: 'side', side: 0, wind: { pY: -0.62, sY: -0.1, aAb0: 0.75, eFl0: -1.7 }, strike: { aFl0: -0.42, aAb0: 1.38, aYw0: 1.05, eFl0: -1.62, pY: 0.3, sY: 0.4, nY: -0.18, sX: 0.08, lYw0: -0.4 } },
  upper: { dur: 0.5, hit: 0.2, cancel: 0.32, reach: 1.1, close: 0.72, dmg: 22, push: 1.5, kind: 'chin', side: 1, wind: { aFl1: -0.25, aAb1: 0.1, eFl1: -1.7, sX: 0.28, kFl0: 0.55, kFl1: 0.55, pY: 0.1 }, strike: { aFl1: -1.22, aAb1: 0.04, aYw1: 0.42, eFl1: -1.95, sX: -0.18, pY: 0.32, sY: 0.3, nX: -0.12 } },
  kick: { dur: 0.64, hit: 0.31, cancel: 0.45, reach: 1.55, close: 1.02, dmg: 26, push: 4.0, kind: 'body', side: 1, leg: true, wind: { lFl1: -1.65, kFl1: 2.05, fFl1: 0.35, bodyPitch: -0.08, kFl0: 0.25, aFl0: -1.15, eFl0: -2.15 }, strike: { lFl1: -1.48, kFl1: 0.1, fFl1: -0.4, bodyPitch: -0.24, pY: 0.18, kFl0: 0.22, lFl0: 0.06, aFl1: 0.3, aAb1: 0.4 } },
  shove: { dur: 0.5, hit: 0.2, cancel: 0.35, reach: 1.2, close: 0.82, dmg: 4, push: 3.2, kind: 'body', side: 2, strike: { aFl0: -1.45, aAb0: 0.1, eFl0: -0.15, aFl1: -1.45, aAb1: 0.1, eFl1: -0.15, sX: 0.2 } },
  // an overhand throw (grenades): the right arm cocks back past the head, then whips through
  throw: { dur: 0.72, hit: 0.34, cancel: 0.55, reach: 0, close: 0, dmg: 0, push: 0, kind: 'throw', side: 1, wind: { aFl1: -2.75, aAb1: 0.35, aYw1: -0.3, eFl1: -1.9, sY: -0.45, pY: -0.25, sX: -0.12, aFl0: -1.2, aYw0: 0.3, eFl0: -0.7, lFl0: -0.35, kFl0: 0.3 }, strike: { aFl1: -1.25, aAb1: 0.12, aYw1: 0.45, eFl1: -0.25, sY: 0.4, pY: 0.3, sX: 0.25, aFl0: -0.3, eFl0: -0.9, lFl1: 0.3, kFl1: 0.25 } },
};

// ---------- forward kinematics ----------
const _L4 = new THREE.Matrix4();
function setTRS(m, tx, ty, tz, ry, rx, rz) {
  const a = Math.cos(rx), b = Math.sin(rx), c = Math.cos(ry), d = Math.sin(ry), e = Math.cos(rz), f = Math.sin(rz);
  const ce = c * e, cf = c * f, de = d * e, df = d * f, te = m.elements;
  te[0] = ce + df * b; te[4] = de * b - cf; te[8] = a * d; te[12] = tx;
  te[1] = a * f; te[5] = a * e; te[9] = -b; te[13] = ty;
  te[2] = cf * b - de; te[6] = df + ce * b; te[10] = a * c; te[14] = tz;
  te[3] = 0; te[7] = 0; te[11] = 0; te[15] = 1;
  return m;
}
function rootMatrix(m, x, y, z, h, S) {
  const c = Math.cos(h) * S, s = Math.sin(h) * S, e = m.elements;
  e[0] = c; e[1] = 0; e[2] = -s; e[3] = 0;
  e[4] = 0; e[5] = S; e[6] = 0; e[7] = 0;
  e[8] = s; e[9] = 0; e[10] = c; e[11] = 0;
  e[12] = x; e[13] = y; e[14] = z; e[15] = 1;
  return m;
}
class Rig {
  constructor(look) {
    this.look = look;
    this.S = look.height || 1;
    this.w = Array.from({ length: NSEG }, () => new THREE.Matrix4());
    this.pts = new Float32Array(NJ * 3);
    this.fist = [new THREE.Vector3(), new THREE.Vector3()];
    this.toe = [new THREE.Vector3(), new THREE.Vector3()];
    this.root = new THREE.Matrix4();
    // the skeleton's shoulders and hips sit where each body's mesh has them (see tools/mh)
    const d = PEOPLE_MANIFEST.bodies[look.fem ? 'f' : 'm'].dims;
    this.shX = d[0]; this.shY = d[1]; this.nY = d[2]; this.hipX = d[3];
    this.hand = [0, 0];   // how far each hand is closed into a fist (0 relaxed .. 1)
    this.blendFrom = null; this.blendT = 1;
    this.ik = null; // set by whoever is holding a gun: see solveGunIK
  }
  fk(p, root) {
    const W = this.w;
    const mul = (out, parent, tx, ty, tz, ry, rx, rz) => out.multiplyMatrices(parent, setTRS(_L4, tx, ty, tz, ry, rx, rz));
    mul(W[0], root, p.hipX, p.hipY, p.hipZ, p.pY, p.bodyPitch + p.pX, p.bodyRoll + p.pZ);
    mul(W[1], W[0], 0, 0.08, 0, p.sY, p.sX, p.sZ);
    mul(W[2], W[1], 0, this.nY, 0, p.nY, p.nX, p.nZ);
    W[3].copy(W[2]); W[4].copy(W[2]);
    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1, a = AK[i], l = LK[i];
      mul(W[5 + i], W[1], s * this.shX, this.shY, 0, -s * p[a[2]], p[a[0]], s * p[a[1]]);
      mul(W[7 + i], W[5 + i], 0, -0.28, 0, 0, p[a[3]], 0);
      // forearm twist: half along the forearm, half at the wrist, so neither joint pinches
      const tw = p[a[5]];
      if (tw) W[7 + i].multiply(setTRS(_L4, 0, 0, 0, s * tw * 0.5, 0, 0));
      mul(W[9 + i], W[7 + i], 0, -0.25, 0, 0, p[a[4]], 0);
      if (tw) W[9 + i].multiply(setTRS(_L4, 0, 0, 0, s * tw * 0.5, 0, 0));
      mul(W[11 + i], W[0], s * this.hipX, -0.03, 0, -s * p[l[2]], p[l[0]], s * p[l[1]]);
      mul(W[13 + i], W[11 + i], 0, -0.44, 0, 0, p[l[3]], 0);
      mul(W[15 + i], W[13 + i], 0, -0.42, 0, 0, p[l[4]], 0);
    }
    if (this.ik) solveGunIK(this, this.ik);
    this.updatePoints();
    if (this.blendT < 1) this.applyBlend();
  }
  // two-bone IK: put arm i's grip point (i: 0 left, 1 right) at t, the elbow bending toward the hint direction
  armIK(i, tx, ty, tz, hx, hy, hz) {
    const W = this.w, S = this.S, s = i ? -1 : 1, K = _ik;
    const sh = K.sh.set(s * this.shX, this.shY, 0).applyMatrix4(W[1]);
    const a = 0.28 * S, b = 0.305 * S;
    const t = K.t.set(tx - sh.x, ty - sh.y, tz - sh.z);
    let d = t.length();
    if (d < 1e-4) return;
    t.multiplyScalar(1 / d);
    d = clamp(d, Math.abs(a - b) + 0.03 * S, (a + b) * 0.998);
    const n = K.n.set(hx, hy, hz);
    n.addScaledVector(t, -n.dot(t));
    if (n.lengthSq() < 1e-8) { n.set(0, -1, 0).addScaledVector(t, t.y); if (n.lengthSq() < 1e-8) n.set(1, 0, 0); }
    n.normalize();
    const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
    const u = K.u.copy(t).multiplyScalar(cosA).addScaledVector(n, sinA);
    const e = K.e.copy(sh).addScaledVector(u, a);
    const f = K.f.set(sh.x + t.x * d - e.x, sh.y + t.y * d - e.y, sh.z + t.z * d - e.z).normalize();
    const z = K.z.copy(f).addScaledVector(u, -f.dot(u));
    if (z.lengthSq() < 1e-8) z.copy(n).negate();
    z.normalize();
    const y = K.h.copy(u).negate();
    frameFrom(W[5 + i], sh, y, z, S);
    const x = K.x.crossVectors(y, z);
    y.copy(f).negate();
    const zf = K.w.crossVectors(x, y);
    frameFrom(W[7 + i], e, y, zf, S);
    e.addScaledVector(f, 0.25 * S);
    frameFrom(W[9 + i], e, y, zf, S);
  }
  updatePoints() {
    const W = this.w, J = this.pts;
    const put = (k, m, x, y, z) => { const e = m.elements; J[k * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; J[k * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; J[k * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; };
    put(J_HEAD, W[2], 0, 0.15, 0); put(J_NECK, W[2], 0, 0, 0);
    put(J_SHL, W[5], 0, 0, 0); put(J_SHR, W[6], 0, 0, 0); put(J_ELL, W[7], 0, 0, 0); put(J_ELR, W[8], 0, 0, 0); put(J_WRL, W[9], 0, 0, 0); put(J_WRR, W[10], 0, 0, 0);
    put(J_PEL, W[0], 0, 0, 0); put(J_HIL, W[11], 0, 0, 0); put(J_HIR, W[12], 0, 0, 0); put(J_KNL, W[13], 0, 0, 0); put(J_KNR, W[14], 0, 0, 0); put(J_ANL, W[15], 0, 0, 0); put(J_ANR, W[16], 0, 0, 0);
    for (let i = 0; i < 2; i++) { this.fist[i].set(0, -0.05, 0.01).applyMatrix4(W[9 + i]); this.toe[i].set(0, -0.035, 0.14).applyMatrix4(W[15 + i]); }
  }
  jp(k, out) { return out.set(this.pts[k * 3], this.pts[k * 3 + 1], this.pts[k * 3 + 2]); }
  // remember the current segment transforms and ease from them into whatever the animation does next. Each segment
  // is held relative to the one it hangs from (the hips in the world): the hips move and turn, every joint turns
  // on its own, and nothing comes apart on the way (getting up from a chair a step away and facing another way
  // used to tear the shirt at the shoulders for a moment)
  startBlend(time = 0.35) {
    if (!this.blendFrom) { this.blendFrom = this.w.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() })); this.blendLoc = this.w.map(() => new THREE.Matrix4()); }
    for (let i = 0; i < NSEG; i++) this.localOf(i, _bm).decompose(this.blendFrom[i].p, this.blendFrom[i].q, this.blendFrom[i].s);
    this.blendT = 0; this.blendDur = time;
  }
  localOf(i, out) { const pa = SEG_PARENT[i]; return pa < 0 ? out.copy(this.w[i]) : out.copy(this.w[pa]).invert().multiply(this.w[i]); }
  stepBlend(dt) { if (this.blendT < 1) this.blendT = Math.min(1, this.blendT + dt / this.blendDur); }
  applyBlend() {
    const t = smooth01(this.blendT), L = this.blendLoc;
    for (let i = 0; i < NSEG; i++) this.localOf(i, L[i]);
    for (let i = 0; i < NSEG; i++) {
      const f = this.blendFrom[i], pa = SEG_PARENT[i];
      L[i].decompose(_bp, _bq, _bs);
      _bp.lerpVectors(f.p, _bp, t); _bq.slerpQuaternions(f.q, _bq, t); _bs.lerpVectors(f.s, _bs, t);
      L[i].compose(_bp, _bq, _bs);
      if (pa < 0) this.w[i].copy(L[i]); else this.w[i].multiplyMatrices(this.w[pa], L[i]);
    }
    this.updatePoints();
  }
}
// which segment each hangs from (parents before children): the chest off the hips, the head off the chest, the
// arms off the chest, the legs off the hips
const SEG_PARENT = [-1, 0, 1, 2, 2, 1, 1, 5, 6, 7, 8, 0, 0, 11, 12, 13, 14];
const _bp = new THREE.Vector3(), _bq = new THREE.Quaternion(), _bs = new THREE.Vector3(), _bm = new THREE.Matrix4();
const _ik = { sh: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), u: new THREE.Vector3(), f: new THREE.Vector3(), e: new THREE.Vector3(), z: new THREE.Vector3(), x: new THREE.Vector3(), w: new THREE.Vector3(), h: new THREE.Vector3() };
const _gk = { X: new THREE.Vector3(), Y: new THREE.Vector3(), Z: new THREE.Vector3(), nk: new THREE.Vector3(), D: new THREE.Vector3(), R: new THREE.Vector3(), U: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0),
  gA: new THREE.Vector3(), lA: new THREE.Vector3(), bA: new THREE.Vector3(), gL: new THREE.Vector3(), lL: new THREE.Vector3(), bL: new THREE.Vector3(), g: new THREE.Vector3(), l: new THREE.Vector3(), b: new THREE.Vector3(), m: new THREE.Vector3(), t: new THREE.Vector3(), o: new THREE.Vector3() };
// torso-local point (x left, y up, z forward, scaled) to world
const _tl = (out, K, o, x, y, z, S) => out.copy(o).addScaledVector(K.X, x * S).addScaledVector(K.Y, y * S).addScaledVector(K.Z, z * S);
// Hands on a gun. g: { two (long gun), aim 0..1, dx/dy/dz aim direction, tx/ty/tz aim point (optional), rec recoil 0..1,
// reload phase 0..1 (or -1), seat (one hand out of a car window), left (gun in the left hand), sway }
// writes back the grip point (gx,gy,gz) and barrel direction (bx,by,bz) for placing the gun model.
function solveGunIK(rig, g) {
  const W = rig.w, S = rig.S, K = _gk;
  const e1 = W[1].elements, e2 = W[2].elements;
  K.X.set(e1[0], e1[1], e1[2]).multiplyScalar(1 / S);
  K.Y.set(e1[4], e1[5], e1[6]).multiplyScalar(1 / S);
  K.Z.set(e1[8], e1[9], e1[10]).multiplyScalar(1 / S);
  K.nk.set(e2[12], e2[13], e2[14]);
  K.o.set(e1[12], e1[13], e1[14]);
  const D = K.D.set(g.dx, g.dy, g.dz).normalize();
  const R = K.R.crossVectors(D, K.up);
  if (R.lengthSq() < 1e-6) R.copy(K.X).negate();
  R.normalize();
  const U = K.U.crossVectors(R, D).normalize();
  const aim = clamp(g.aim, 0, 1), rec = g.rec || 0;
  const hand = g.left ? 0 : 1, sd = g.left ? -1 : 1;
  // ---- aimed ----
  if (g.seat) {
    // one arm out toward the target from the shoulder
    _tl(K.gA, K, K.o, sd * -rig.shX, rig.shY, 0, S).addScaledVector(D, 0.5 * S).addScaledVector(U, -0.04 * S);
  } else if (g.two) {
    // stock in the shoulder, cheek on the stock, eye down the sights
    K.gA.copy(K.nk).addScaledVector(U, 0.03 * S).addScaledVector(D, 0.38 * S).addScaledVector(R, 0.03 * S);
    K.lA.copy(K.gA).addScaledVector(D, 0.2 * S).addScaledVector(U, -0.03 * S);
  } else {
    // both arms out, the pistol at eye height
    K.gA.copy(K.nk).addScaledVector(U, 0.06 * S).addScaledVector(D, 0.5 * S).addScaledVector(R, 0.035 * S);
    K.lA.copy(K.gA).addScaledVector(R, -0.03 * S).addScaledVector(U, -0.035 * S).addScaledVector(D, -0.015 * S);
  }
  K.gA.addScaledVector(D, -0.06 * rec * S).addScaledVector(U, 0.025 * rec * S);
  K.bA.copy(D).addScaledVector(U, 0.22 * rec);
  if (g.tx !== undefined && aim > 0.5) { K.b.set(g.tx - K.gA.x, g.ty - K.gA.y, g.tz - K.gA.z); if (K.b.lengthSq() > 4) K.bA.copy(K.b.normalize()).addScaledVector(U, 0.22 * rec); }
  K.bA.normalize();
  // ---- carried low ----
  const sw = (g.sway || 0) * S;
  if (g.seat) { _tl(K.gL, K, K.o, sd * -0.12, 0.12, 0.3, S); K.bL.copy(K.Z).addScaledVector(K.Y, -0.3).normalize(); }
  else if (g.two) {
    _tl(K.gL, K, K.o, -0.17, -0.03, 0.2 + sw * 0.3, S);
    K.bL.copy(K.Z).multiplyScalar(0.8).addScaledVector(K.Y, -0.42).addScaledVector(K.X, 0.42).normalize();
    K.lL.copy(K.gL).addScaledVector(K.bL, 0.3 * S);
  } else {
    _tl(K.gL, K, K.o, -0.21, -0.1, 0.12 + sw, S);
    K.bL.copy(K.Z).multiplyScalar(0.55).addScaledVector(K.Y, -1).normalize();
  }
  // ---- blend ----
  const gp = K.g.copy(K.gL).lerp(K.gA, aim);
  const bd = K.b.copy(K.bL).lerp(K.bA, aim).normalize();
  let lp = null;
  if (!g.seat && g.two) lp = K.l.copy(K.lL).lerp(K.lA, aim);
  // a pistol's support hand joins once the gun is coming up
  else if (!g.seat && aim > 0.3) lp = K.l.copy(gp).addScaledVector(R, -0.03 * S).addScaledVector(U, -0.035 * S).addScaledVector(D, -0.015 * S);
  // ---- reloading: the support hand goes to the magazine and back ----
  if (g.reload >= 0 && !g.seat) {
    const p = g.reload;
    const m = K.m.copy(gp).addScaledVector(bd, g.two ? 0.1 * S : 0).addScaledVector(K.Y, -0.1 * S);
    const out = K.t.copy(m).addScaledVector(K.Y, -0.22 * S).addScaledVector(K.X, 0.12 * S);
    const k = p < 0.25 ? smooth01(p / 0.25) : p > 0.85 ? 1 - smooth01((p - 0.85) / 0.15) : 1;
    const dip = p > 0.25 && p < 0.65 ? Math.sin((p - 0.25) / 0.4 * Math.PI) : 0;
    const tgt = K.o.copy(m).lerp(out, dip);
    if (!lp) { lp = K.l.copy(gp); }
    lp.lerp(tgt, k);
  }
  // ---- solve ----
  const hR = g.two ? 0.9 : 0.5;
  rig.armIK(hand, gp.x, gp.y, gp.z, -U.x * 0.6 + R.x * hR * sd, -U.y * 0.6 + R.y * hR * sd - 0.4, -U.z * 0.6 + R.z * hR * sd);
  if (lp) rig.armIK(1 - hand, lp.x, lp.y, lp.z, -U.x - R.x * 0.4 * sd, -U.y - R.y * 0.4 * sd - 0.3, -U.z - R.z * 0.4 * sd);
  // where the gun ended up: the hand's grip point
  const he = W[9 + hand].elements;
  g.gx = he[12] + (he[4] * -0.055 + he[8] * 0.012); g.gy = he[13] + (he[5] * -0.055 + he[9] * 0.012); g.gz = he[14] + (he[6] * -0.055 + he[10] * 0.012);
  g.bx = bd.x; g.by = bd.y; g.bz = bd.z;
}

// ---------- animation state: builds a pose from locomotion + overlays ----------
const bump = (q, c, w) => { const d = wrapAngle(q - c) / w; return Math.exp(-d * d); };
class Anim {
  constructor() {
    this.p = newPose();
    this.ph = rand(0, TAU); this.amp = 0; this.run = 0; this.t = rand(0, 60); this.seed = rand(0, 10);
    this.guard = 0; this.block = 0; this.hands = 0; this.wave = 0; this.cower = 0; this.reach = 0; this.reachArm = 2;
    this.air = 0; this.land = 0; this.seat = 0; this.steer = 0; this.crouch = 0;
    this.atk = null; this.atkT = 0;
    this.r = new Float32Array(12);
    this.clip = null; this.clipT = 0;
    this.freeze = 0; this.lean = 0; this.stepFoot = 0;
    // guns: 0 none, 1 pistol, 2 long gun; aimW raises it; legs can turn toward a strafe (legYaw) or walk backward
    this.gun = 0; this.aimW = 0; this.aimPitch = 0; this.legYaw = 0; this.back = false; this.slump = 0;
    this.dance = 0; this.danceStyle = 0; this.danceT = 0;
    this.phone = 0;   // looking at a phone in the right hand
    this.call = 0;    // or holding it to the ear
    this.film = 0;    // or holding it up in front, filming something
    this.jog = 0;     // out for a run: a running gait at jogging speed
    this.gest = 0;    // talking with the hands
    this.lookW = 0; this.lookYaw = 0; this.lookPitch = 0;   // turning the head toward something
    this.nod = 0;
    this.benchW = 0;  // sitting on a bench
    this.cupW = 0; this.bagW = 0;   // carrying a coffee (left hand) or a shopping bag (right)
    this.umbW = 0;    // holding an umbrella up (right hand; Umbrellas in 05d draws it)
    this.cprW = 0; this.hoseW = 0;   // a paramedic doing chest compressions; a firefighter on a hose
    this.guitarW = 0;   // playing a guitar
    this.jackW = 0; this.jackOn = 0;  // on a jackhammer (and whether it's running)
    this.pushW = 0;   // pushing something (a wheelbarrow, a shopping cart)
    // a little personality: how the arms swing, how upright, where the hands go when standing about
    const r = mulberry32((this.seed * 1e6) | 0);
    this.armSwing = 0.6 + 0.65 * r(); this.slouch = -0.03 + 0.11 * r() * r(); this.headDown = 0.12 * r() * r();
    const k = r();
    this.stance = k < 0.45 ? null : k < 0.64 ? 'pockets' : k < 0.76 ? 'behind' : k < 0.87 ? 'hips' : 'folded';
    this.stanceWalk = this.stance === 'pockets' ? r() < 0.4 : this.stance === 'behind' ? r() < 0.25 : false;
    this.stanceW = 0;
  }
  attack(name) { this.atk = ATTACKS[name]; this.atkT = 0; this.atkName = name; }
  // spring kicks: hp/hy/hr head pitch/yaw/roll, sp/sy/sr spine
  jolt(hp, hy, hr, sp, sy, sr) { const R = this.r; R[6] += hp; R[7] += hy; R[8] += hr; R[9] += sp; R[10] += sy; R[11] += sr; }
  playClip(name) { this.clip = CLIPS[name]; this.clipT = 0; }
  // speed in m/s along the ground; returns footfall events (1 = a foot just landed)
  update(dt, speed, S) {
    const p = this.p;
    if (this.freeze > 0) { this.freeze = Math.max(0, this.freeze - dt); return 0; }
    this.t += dt;
    let foot = 0;
    // ----- locomotion -----
    const runT = Math.max(smooth01((speed - 2.3) / 2.2), this.jog ? smooth01((speed - 1.1) / 1.2) : 0);
    this.run = damp(this.run, runT, 6, dt);
    this.amp = damp(this.amp, smooth01(speed / 0.8), 8, dt);
    const stride = lerp(1.45, this.jog ? 2.05 : 2.75 * (1 + 0.3 * clamp((speed - 6.5) / 2.8, 0, 1)), this.run) * S;
    const prev = this.ph;
    if (this.back) {
      this.ph = ((this.ph - speed * dt / stride * TAU) % TAU + TAU) % TAU;
      if ((prev >= 0.15 && this.ph < 0.15) || (prev >= Math.PI + 0.15 && this.ph < Math.PI + 0.15)) foot = 1;
    } else {
      this.ph = (this.ph + speed * dt / stride * TAU) % TAU;
      if ((prev < 0.15 && this.ph >= 0.15) || (prev < Math.PI + 0.15 && this.ph >= Math.PI + 0.15)) foot = 1;
    }
    const amp = this.amp, run = this.run, walk = 1 - run;
    poseCopy(p, POSES_NEUTRAL);
    for (let i = 0; i < 2; i++) {
      const q = this.ph + i * Math.PI, cq = Math.cos(q);
      const l = LK[i], a = AK[i];
      const hip = (-0.4 * cq + 0.03) * walk + (-0.74 * cq - 0.12) * run;
      const knee = (0.07 + 0.2 * bump(q, 0.5, 0.42) + 0.93 * bump(q, 4.45, 0.62)) * walk + (0.3 + 0.32 * bump(q, 0.55, 0.45) + 1.7 * bump(q, 4.15, 0.8)) * run;
      p[l[0]] = hip * amp;
      p[l[3]] = 0.04 + (knee - 0.04) * amp;
      const toeOff = (0.55 * bump(q, 3.75, 0.35)) * walk + 0.75 * bump(q, 3.5, 0.4) * run;
      const toeUp = 0.25 * bump(q, 5.7, 0.5) + 0.12 * bump(q, 0.1, 0.25);
      p[l[4]] = (toeOff - toeUp) * amp;
      // arms swing against the legs
      const sw = (0.32 * walk * this.armSwing + 0.68 * run) * cq;
      p[a[0]] = sw * amp + 0.02 - 0.12 * run * amp;
      p[a[1]] = 0.09 + 0.06 * run;
      p[a[3]] = -0.16 - (0.22 * Math.max(0, -sw) / 0.32) * walk * amp - (1.3 + 0.25 * cq) * run * amp;
    }
    const c = Math.cos(this.ph);
    const sway = this.sway || 1;   // women's hips swing more as they walk
    p.pY = (-0.09 * walk - 0.16 * run) * c * amp * (0.75 + 0.25 * sway);
    p.pZ = 0.03 * Math.sin(2 * this.ph) * amp * walk * sway;
    p.sY = (0.11 * walk + 0.2 * run) * c * amp;
    p.sX = 0.03 * amp + 0.13 * run * amp + this.slouch * walk;
    p.nX += this.headDown * walk * amp;
    p.bodyRoll = this.lean;
    // idle: breathing, weight shifting, looking around
    const idle = 1 - amp;
    if (idle > 0.01) {
      const t = this.t, sd = this.seed;
      p.sX += 0.014 * Math.sin(t * 1.7) * idle;
      p.pZ += 0.025 * Math.sin(t * 0.37 + sd) * idle;
      p.lAb0 += 0.03 * idle; p.lAb1 += 0.03 * idle;
      p.nY += 0.32 * Math.sin(t * 0.23 + sd) * Math.max(0, Math.sin(t * 0.11 + sd * 2)) * idle * (1 - this.lookW);
      p.aAb0 += 0.03 * idle; p.aAb1 += 0.03 * idle;
      // standing with the weight on one leg, now one and now the other: the free knee eases and the foot turns out,
      // the hips drop toward it and slide over the standing leg, the shoulders tilt back the other way
      const cw = idle * (this.gun || this.atk ? 0 : 1) * (1 - this.guard) * (1 - this.crouch) * (1 - this.dance) * (0.6 + 0.4 * ((sd * 13.7) % 1));
      if (cw > 0.01) {
        const ws = clamp(Math.sin(t * (0.25 + 0.2 * ((sd * 7.3) % 1)) + sd * 5.1) * 2.5, -1, 1), f = ws > 0 ? 0 : 1, k = Math.abs(ws) * cw;
        const l = LK[f], side = f === 0 ? -1 : 1;   // free leg on the left: the left hip drops (negative roll)
        p[l[3]] += 0.2 * k; p[l[0]] -= 0.06 * k; p[l[2]] -= 0.12 * k;
        const roll = 0.045 * side * k;
        p.pZ += roll; p.hipX += 0.025 * side * k; p.sZ -= 1.5 * roll; p.nZ += 0.35 * roll;
      }
    }
    // hands in the pockets (some walk that way too), behind the back, on the hips
    if (this.stance) {
      const want = (idle > 0.6 || (this.stanceWalk && run < 0.2)) && !this.gun && !this.atk && this.benchW < 0.1 && this.seat < 0.1 && this.guard < 0.1 && this.dance < 0.1 && this.crouch < 0.1 && this.cower < 0.1 && this.hands < 0.1 ? 1 : 0;
      this.stanceW += (want - this.stanceW) * (1 - Math.exp(-(want ? 2.5 : 6) * dt));
      if (this.stanceW > 0.01) {
        poseMix(p, POSES[this.stance], this.stanceW * (want && idle < 0.6 ? 0.92 : 1), ARM_KEYS);
        // walking with the hands in the pockets: the shoulders still swing a touch
        if (idle < 0.6) { p.aFl0 += 0.05 * Math.cos(this.ph) * amp; p.aFl1 -= 0.05 * Math.cos(this.ph) * amp; }
      }
    }
    if (this.benchW > 0.01) {
      poseMix(p, this.seatPose || POSES.bench, this.benchW);
      p.nY += 0.25 * Math.sin(this.t * 0.21 + this.seed) * this.benchW * (1 - this.lookW);
    }
    // ----- dancing: knees on the beat (about 124 bpm), hips swaying, three styles of arms -----
    if (this.dance > 0.01) {
      const w = this.dance, bt = (this.t + this.danceT) * 2.07 * Math.PI;
      const b = Math.sin(bt), b2 = Math.sin(bt * 0.5), st = this.danceStyle;
      const kb = 0.16 + 0.17 * Math.abs(b);
      p.kFl0 += kb * w; p.kFl1 += kb * w; p.lFl0 -= kb * 0.55 * w; p.lFl1 -= kb * 0.55 * w; p.fFl0 += 0.05 * w; p.fFl1 += 0.05 * w;
      p.pZ += 0.1 * b2 * w; p.bodyRoll += 0.04 * b2 * w; p.pY += 0.2 * Math.sin(bt * 0.25) * w;
      p.sY += 0.22 * Math.sin(bt * 0.5 + 1) * w; p.sX += 0.05 * w; p.nX += (0.12 * Math.abs(b) - 0.05) * w; p.nY += 0.2 * Math.sin(bt * 0.25 + 2) * w;
      if (st === 0) {
        p.aFl0 += (-2.25 + 0.35 * b - p.aFl0) * w; p.aFl1 += (-2.25 - 0.35 * b - p.aFl1) * w;
        p.aAb0 += (0.45 - p.aAb0) * w; p.aAb1 += (0.45 - p.aAb1) * w; p.eFl0 += (-0.9 - p.eFl0) * w; p.eFl1 += (-0.9 - p.eFl1) * w;
      } else if (st === 1) {
        p.aFl0 += (-0.7 + 0.45 * b - p.aFl0) * w; p.aFl1 += (-0.7 - 0.45 * b - p.aFl1) * w;
        p.aAb0 += (0.25 - p.aAb0) * w; p.aAb1 += (0.25 - p.aAb1) * w; p.eFl0 += (-1.9 - p.eFl0) * w; p.eFl1 += (-1.9 - p.eFl1) * w;
      } else {
        p.aFl1 += (-2.6 + 0.2 * b - p.aFl1) * w; p.aAb1 += (0.3 - p.aAb1) * w; p.eFl1 += (-0.4 - p.eFl1) * w;
        p.aFl0 += (-0.5 + 0.4 * b2 - p.aFl0) * w; p.eFl0 += (-1.6 - p.eFl0) * w; p.aAb0 += (0.3 - p.aAb0) * w;
      }
    }
    // ----- fighting stance -----
    if (this.guard > 0.01) {
      const g = this.guard;
      poseMix(p, POSES.guard, g, UPPER_KEYS);
      p.pY += (POSES.guard.pY - p.pY) * g;
      const stand = g * (1 - amp * 0.85);
      poseMix(p, POSES.guard, stand, LEG_KEYS);
      // a light bounce on the balls of the feet
      p.kFl0 += 0.05 * Math.sin(this.t * 7.5) * stand; p.kFl1 += 0.05 * Math.sin(this.t * 7.5) * stand;
    }
    // crouching: hips pitched forward, both knees deep, head up to keep looking ahead
    if (this.crouch > 0.01) {
      const k = this.crouch;
      p.bodyPitch += 0.32 * k;
      p.lFl0 -= 1.32 * k; p.lFl1 -= 1.32 * k; p.kFl0 += 1.75 * k; p.kFl1 += 1.75 * k; p.fFl0 += 0.08 * k; p.fFl1 += 0.08 * k;
      p.lAb0 += 0.06 * k; p.lAb1 += 0.06 * k;
      p.sX += 0.1 * k; p.nX -= 0.42 * k;
      if (!this.gun || this.aimW < 0.5) { p.aFl0 -= 0.3 * k; p.aFl1 -= 0.3 * k; p.eFl0 -= 0.55 * k; p.eFl1 -= 0.55 * k; }
    }
    if (this.block > 0.01) poseMix(p, POSES.block, this.block, UPPER_KEYS);
    // ----- attack -----
    if (this.atk) {
      const A = this.atk, h = A.hit, d = A.dur, t = this.atkT;
      let ws, ww = 0;
      if (A.wind) {
        ww = t < h ? Math.sin(clamp(t / h, 0, 1) * Math.PI) : 0;
        ws = t < h * 0.45 ? 0 : t < h ? smooth01((t - h * 0.45) / (h * 0.55)) : t < h + 0.05 ? 1 : 1 - smooth01((t - h - 0.05) / (d - h - 0.05));
      } else ws = t < h ? 1 - Math.pow(1 - t / h, 2.2) : t < h + 0.04 ? 1 : 1 - smooth01((t - h - 0.04) / (d - h - 0.04));
      if (ww > 0) for (const k in A.wind) p[k] += (A.wind[k] - p[k]) * ww;
      for (const k in A.strike) p[k] += (A.strike[k] - p[k]) * ws;
      this.atkT += dt;
      if (this.atkT >= d) this.atk = null;
    }
    // ----- carrying things -----
    if (this.bagW > 0.01) {
      const w = this.bagW;
      p.aFl1 += (p.aFl1 * 0.35 - p.aFl1) * w; p.aAb1 += (0.2 - p.aAb1) * w; p.eFl1 += (-0.08 - p.eFl1) * w; p.tw1 += (0 - p.tw1) * w;
    }
    if (this.cupW > 0.01) {
      const w = this.cupW;
      p.aFl0 += (-0.12 + 0.04 * Math.cos(this.ph) * this.amp - p.aFl0) * w; p.aAb0 += (0.1 - p.aAb0) * w; p.aYw0 += (0.12 - p.aYw0) * w;
      p.eFl0 += (-1.45 - p.eFl0) * w; p.wr0 += (0.05 - p.wr0) * w; p.tw0 += (0 - p.tw0) * w;
    }
    if (this.umbW > 0.01) {
      // an umbrella held up: the right hand in front of the shoulder, the forearm upright, the fist round the shaft
      const w = this.umbW;
      p.aFl1 += (-0.62 - p.aFl1) * w; p.aAb1 += (0.12 - p.aAb1) * w; p.aYw1 += (0.35 - p.aYw1) * w; p.eFl1 += (-1.9 - p.eFl1) * w; p.wr1 += (0.1 - p.wr1) * w; p.tw1 += (0.95 - p.tw1) * w;
    }
    if (this.cprW > 0.01) {
      // chest compressions: kneeling over them, arms straight, rocking down from the hips about twice a second
      const w = this.cprW, pump = Math.max(0, Math.sin(this.t * 11.5));
      p.bodyPitch += (0.5 + 0.14 * pump) * w; p.nX += 0.25 * w;
      p.aFl0 += (-0.95 - p.aFl0) * w; p.aFl1 += (-0.95 - p.aFl1) * w; p.aAb0 += (-0.08 - p.aAb0) * w; p.aAb1 += (-0.08 - p.aAb1) * w;
      p.aYw0 += (0.3 - p.aYw0) * w; p.aYw1 += (0.3 - p.aYw1) * w; p.eFl0 += (-0.08 - p.eFl0) * w; p.eFl1 += (-0.08 - p.eFl1) * w;
    }
    if (this.hoseW > 0.01) {
      // on a hose: both hands on the nozzle at the hip, braced against it, one foot forward
      const w = this.hoseW;
      p.bodyPitch += 0.14 * w;
      p.aFl1 += (-0.5 - p.aFl1) * w; p.eFl1 += (-1.25 - p.eFl1) * w; p.aYw1 += (0.45 - p.aYw1) * w; p.aAb1 += (0.12 - p.aAb1) * w;
      p.aFl0 += (-0.75 - p.aFl0) * w; p.eFl0 += (-0.95 - p.eFl0) * w; p.aYw0 += (0.55 - p.aYw0) * w; p.aAb0 += (0.15 - p.aAb0) * w;
      p.lFl0 -= 0.3 * w; p.kFl0 += 0.25 * w; p.kFl1 += 0.15 * w;
    }
    if (this.jackW > 0.01) {
      // a jackhammer: both hands down on the handles, leaning over it, shaking while it runs
      const w = this.jackW, sh = this.jackOn ? Math.sin(this.t * 70) * 0.025 : 0;
      p.bodyPitch += (0.3 + sh) * w; p.nX += 0.2 * w;
      for (const i of [0, 1]) { p['aFl' + i] += (-0.5 + sh - p['aFl' + i]) * w; p['eFl' + i] += (-0.3 - p['eFl' + i]) * w; p['aAb' + i] += (0.2 - p['aAb' + i]) * w; p['aYw' + i] += (0.12 - p['aYw' + i]) * w; }
      p.kFl0 += 0.2 * w; p.kFl1 += 0.2 * w;
    }
    if (this.pushW > 0.01) {
      // pushing: both hands forward on the handles at waist height, leaning into it a little
      const w = this.pushW;
      p.bodyPitch += 0.12 * w;
      for (const i of [0, 1]) { p['aFl' + i] += (-0.6 - p['aFl' + i]) * w; p['eFl' + i] += (-0.4 - p['eFl' + i]) * w; p['aAb' + i] += (0.12 - p['aAb' + i]) * w; p['aYw' + i] += (0.08 - p['aYw' + i]) * w; }
    }
    if (this.guitarW > 0.01) {
      // a guitar: the left hand up the neck, the right strumming across the body
      const w = this.guitarW, st = Math.sin(this.t * 9) * 0.18;
      p.aFl0 += (-0.75 - p.aFl0) * w; p.aAb0 += (0.35 - p.aAb0) * w; p.aYw0 += (0.6 - p.aYw0) * w; p.eFl0 += (-1.2 - p.eFl0) * w;
      p.aFl1 += (-0.3 - p.aFl1) * w; p.aAb1 += (0.25 - p.aAb1) * w; p.aYw1 += (0.9 - p.aYw1) * w; p.eFl1 += (-1.45 + st - p.eFl1) * w;
      p.nX += 0.15 * w; p.nY += 0.2 * w;
    }
    // ----- arm overlays -----
    if (this.phone > 0.01) {
      const w = this.phone;
      p.aFl1 += (-0.42 - p.aFl1) * w; p.aAb1 += (0.14 - p.aAb1) * w; p.aYw1 += (0.32 - p.aYw1) * w; p.eFl1 += (-1.95 - p.eFl1) * w; p.wr1 += (0.25 - p.wr1) * w; p.tw1 += (1.15 - p.tw1) * w;
      p.nX += 0.42 * w; p.sX += 0.04 * w;
    }
    if (this.call > 0.01) {
      // on a call: the phone at the ear, head tipped toward it
      const w = this.call;
      // (the head holds still against the phone: no idle turning away from it)
      p.nY *= 1 - 0.85 * w; p.nX *= 1 - 0.5 * w;
      p.aFl1 += (-1.3 - p.aFl1) * w; p.aAb1 += (0.3 - p.aAb1) * w; p.aYw1 += (0.75 - p.aYw1) * w; p.eFl1 += (-2.28 - p.eFl1) * w; p.wr1 += (-0.42 - p.wr1) * w; p.tw1 += (-0.36 - p.tw1) * w;
      p.nZ += 0.12 * w; p.nY -= 0.08 * w; p.nX += 0.06 * w;
    }
    if (this.film > 0.01) {
      // filming: the phone held up at eye height in the right hand, elbow out a little, the head steady behind it
      const w = this.film;
      p.nY *= 1 - 0.7 * w;
      p.aFl1 += (-1.3 - p.aFl1) * w; p.aAb1 += (0.16 - p.aAb1) * w; p.aYw1 += (0.5 - p.aYw1) * w; p.eFl1 += (-1.15 - p.eFl1) * w; p.wr1 += (0.1 - p.wr1) * w; p.tw1 += (0.35 - p.tw1) * w;
      p.nX += -0.05 * w;
    }
    // talking: the hands rise now and then, palms turned up, beating time with the words
    if (this.gest > 0.01) {
      const w = this.gest, t = this.t, sd = this.seed;
      const beat = Math.sin(t * 4.1 + sd) * 0.6 + Math.sin(t * 6.7 + sd * 3) * 0.4;
      const e1 = smooth01(Math.sin(t * 0.6 + sd) * 1.4 + 0.35) * w, e0 = smooth01(Math.sin(t * 0.45 + sd * 1.7) * 1.4 - 0.3) * w * 0.8;
      for (let i = 0; i < 2; i++) {
        const e = i ? e1 : e0;
        if (e < 0.01) continue;
        const a = AK[i], bt = i ? beat : -beat * 0.7;
        p[a[0]] += (-0.3 - 0.07 * bt - p[a[0]]) * e; p[a[1]] += (0.2 - p[a[1]]) * e; p[a[2]] += (0.22 - p[a[2]]) * e;
        p[a[3]] += (-1.4 - 0.22 * bt - p[a[3]]) * e; p[a[4]] += (-0.1 + 0.15 * bt - p[a[4]]) * e; p[a[5]] += (0.9 - p[a[5]]) * e;
      }
      p.nY += 0.06 * Math.sin(t * 1.3 + sd) * w; p.nX += 0.03 * beat * w;
    }
    // listening: a nod now and then
    if (this.nod > 0.01) { p.nX += 0.11 * Math.max(0, Math.sin(this.t * 7)) * this.nod; this.nod = Math.max(0, this.nod - dt * 0.9); }
    // turning to look at something (the eyes would lead; the head does most of it, the chest a little)
    if (this.lookW > 0.01) {
      const w = this.lookW * (1 - 0.85 * this.call);   // (a phone at the ear keeps the head where it is)
      p.nY += this.lookYaw * 0.78 * w; p.sY += this.lookYaw * 0.22 * w; p.nX += this.lookPitch * w;
    }
    if (this.hands > 0.01) poseMix(p, POSES.hands, this.hands, ARM_KEYS);
    if (this.cower > 0.01) poseMix(p, POSES.cower, this.cower, UPPER_KEYS);
    if (this.reach > 0.01) {
      if (this.reachArm === 2) poseMix(p, POSES.reach, this.reach, UPPER_KEYS);
      else poseMix(p, POSES.reach, this.reach, AK[this.reachArm]);
    }
    if (this.wave > 0.01) {
      const w = this.wave;
      p.aFl1 += (-2.5 - p.aFl1) * w; p.aAb1 += (0.5 + 0.28 * Math.sin(this.t * 9) - p.aAb1) * w; p.eFl1 += (-0.55 - p.eFl1) * w; p.aYw1 += (-0.2 - p.aYw1) * w;
    }
    // ----- airborne / landing -----
    if (this.air > 0.01) poseMix(p, POSES.air, this.air, [...LEG_KEYS, ...ARM_KEYS]);
    if (this.land > 0.01) { p.kFl0 += 0.7 * this.land; p.kFl1 += 0.7 * this.land; p.lFl0 -= 0.4 * this.land; p.lFl1 -= 0.4 * this.land; p.sX += 0.25 * this.land; this.land = Math.max(0, this.land - dt * 4); }
    // ----- holding a gun: the arms are placed by IK; the spine and head follow the aim -----
    if (this.gun && this.aimW > 0.01) {
      const w = this.aimW, pt = this.aimPitch;
      p.sX += (-pt * 0.28 + 0.04) * w; p.nX += -pt * 0.5 * w;
      if (this.gun === 2) { p.sY += -0.42 * w; p.nY += 0.4 * w; p.nZ += 0.1 * w; p.nX += 0.08 * w; }
      // a steadier, wider base while standing still
      const still = w * (1 - this.amp);
      p.lFl0 -= 0.12 * still; p.lFl1 += 0.1 * still; p.kFl0 += 0.12 * still; p.kFl1 += 0.14 * still; p.lAb0 += 0.04 * still; p.lAb1 += 0.04 * still;
    }
    // ----- hit reactions on springs -----
    const R = this.r;
    for (let k = 0; k < 6; k++) { const ks = k < 3 ? 150 : 95, kd = k < 3 ? 13 : 10; R[k + 6] += (-ks * R[k] - kd * R[k + 6]) * dt; R[k] += R[k + 6] * dt; }
    p.nX += R[0]; p.nY += R[1]; p.nZ += R[2]; p.sX += R[3]; p.sY += R[4]; p.sZ += R[5];
    // ----- sitting (cars) -----
    if (this.seat > 0.001) {
      poseMix(p, POSES.seat, this.seat);
      const st = this.steer * this.seat;
      p.aFl0 -= 0.32 * st; p.aFl1 += 0.32 * st; p.aAb0 += 0.12 * st; p.aAb1 -= 0.12 * st; p.nY -= 0.3 * st; p.sZ -= 0.05 * st;
    }
    if (this.slump > 0.01) poseMix(p, POSES.slump, this.slump, UPPER_KEYS);
    // ----- a held pose (sunbathing, keeping watch) -----
    if (this.overW > 0.01 && this.over) poseMix(p, this.over, this.overW);
    // ----- swimming (07d_swim.js): the stroke goes round with the distance covered -----
    if (this.swim > 0.01) {
      const len = lerp(2.1, 2.3, this.swimFast || 0) * S;
      this.swimPh = ((this.swimPh || 0) + Math.max(this.swimSp || 0, 0.35) / len * TAU * dt) % (TAU * 64);
      poseMix(p, swimPose(this, _swimOut), this.swim);
    }
    // ----- keyframed clip (getting up) -----
    if (this.clip) {
      this.clipT += dt;
      const cp = clipPose(this.clip, Math.min(this.clipT, this.clip.dur));
      const w = this.clipT < this.clip.dur - 0.25 ? 1 : 1 - smooth01((this.clipT - this.clip.dur + 0.25) / 0.25);
      poseMix(p, cp, w);
      if (this.clipT >= this.clip.dur) this.clip = null;
    }
    // ----- a head held at an angle (in the barber's chair: tilted away from the clippers, chin down) -----
    if (this.tilt) { p.nX += this.tilt[0]; p.nY += this.tilt[1]; p.nZ += this.tilt[2]; }
    // ----- strafing: the hips turn toward where the feet go, the chest stays on target -----
    if (this.legYaw) { p.pY += this.legYaw; p.sY -= this.legYaw * 0.85; p.nY -= this.legYaw * 0.15; }
    // ----- keep feet flat while standing, put the lower foot on the ground -----
    this.ground(p);
    return foot;
  }
  ground(p) {
    const bp = p.bodyPitch + p.pX;
    let best = 0;
    for (let i = 0; i < 2; i++) {
      const l = LK[i];
      const a = bp + p[l[0]], b = a + p[l[3]];
      // stance feet stay level with the ground
      const flat = -(a + p[l[3]]);
      const f = p[l[4]];
      p[l[4]] = f + flat * p.ground;
      const fw = f;
      const ank = fw > 0 ? 0.07 * Math.cos(fw) + 0.15 * Math.sin(fw) : 0.07 * Math.cos(fw) - 0.05 * Math.sin(fw);
      // (a pelvis rolled to one side raises that hip and drops the other)
      const v = (0.44 * Math.cos(a) + 0.42 * Math.cos(b)) * Math.cos(p[l[1]]) + ank - (i ? -1 : 1) * Math.sin(p.bodyRoll + p.pZ) * 0.105;
      if (v > best) best = v;
    }
    p.hipY += (best + 0.03 - p.hipY) * p.ground;
  }
}
const POSES_NEUTRAL = newPose();
const _swimOut = newPose();

// ---------- ragdolls (Verlet particles + distance constraints) ----------
const RD_R = [0.11, 0.07, 0.075, 0.075, 0.05, 0.05, 0.05, 0.05, 0.11, 0.08, 0.08, 0.06, 0.06, 0.06, 0.06];
const RD_IM = [1.3, 0.8, 0.9, 0.9, 1.7, 1.7, 2.6, 2.6, 0.55, 0.8, 0.8, 1.2, 1.2, 1.8, 1.8];
// [a, b, length, stiffness, kind] lengths for a standing adult (scaled per body); kind 1 = only a minimum distance
const RD_LINKS = [
  [J_HEAD, J_NECK, 0.15, 1], [J_NECK, J_SHL, 0.2025, 1], [J_NECK, J_SHR, 0.2025, 1], [J_SHL, J_SHR, 0.38, 1],
  [J_SHL, J_ELL, 0.28, 1], [J_ELL, J_WRL, 0.25, 1], [J_SHR, J_ELR, 0.28, 1], [J_ELR, J_WRR, 0.25, 1],
  [J_NECK, J_PEL, 0.56, 0.9], [J_PEL, J_HIL, 0.0996, 1], [J_PEL, J_HIR, 0.0996, 1], [J_HIL, J_HIR, 0.19, 1],
  [J_SHL, J_HIL, 0.5286, 0.8], [J_SHR, J_HIR, 0.5286, 0.8], [J_SHL, J_HIR, 0.593, 0.5], [J_SHR, J_HIL, 0.593, 0.5], [J_SHL, J_PEL, 0.5255, 0.7], [J_SHR, J_PEL, 0.5255, 0.7],
  [J_HIL, J_KNL, 0.44, 1], [J_KNL, J_ANL, 0.42, 1], [J_HIR, J_KNR, 0.44, 1], [J_KNR, J_ANR, 0.42, 1],
  [J_HEAD, J_SHL, 0.2907, 0.45], [J_HEAD, J_SHR, 0.2907, 0.45],
  [J_SHL, J_WRL, 0.17, 1, 1], [J_SHR, J_WRR, 0.17, 1, 1], [J_HIL, J_ANL, 0.27, 1, 1], [J_HIR, J_ANR, 0.27, 1, 1],
  [J_HEAD, J_PEL, 0.6, 1, 1], [J_KNL, J_KNR, 0.13, 0.5, 1], [J_ANL, J_ANR, 0.11, 0.5, 1], [J_HEAD, J_WRL, 0.1, 0.5, 1], [J_HEAD, J_WRR, 0.1, 0.5, 1],
];
const _rv = new THREE.Vector3(), _rx = new THREE.Vector3(), _ry = new THREE.Vector3(), _rz = new THREE.Vector3(), _rz2 = new THREE.Vector3();
class Ragdoll {
  constructor(rig) {
    this.rig = rig; this.S = rig.S;
    // rest lengths: the trunk's links come from this body's own skeleton (shoulders and hips differ by body)
    const sx = rig.shX, sy = rig.shY, ny = rig.nY, hx = rig.hipX;
    const pt = { [J_PEL]: [0, 0], [J_NECK]: [0, 0.08 + ny], [J_HEAD]: [0, 0.23 + ny], [J_SHL]: [sx, 0.08 + sy], [J_SHR]: [-sx, 0.08 + sy], [J_HIL]: [hx, -0.03], [J_HIR]: [-hx, -0.03] };
    this.len = RD_LINKS.map(L => (pt[L[0]] && pt[L[1]] && !L[4]) ? Math.hypot(pt[L[0]][0] - pt[L[1]][0], pt[L[0]][1] - pt[L[1]][1]) : L[2]);
    this.p = new Float32Array(NJ * 3); this.q = new Float32Array(NJ * 3);
    this.gh = new Float32Array(NJ);
    this.calm = 0; this.settled = false; this.t = 0; this.acc = 0; this.impactT = 0; this.maxImpact = 0;
  }
  // start from the rig's current joints, moving with velocity (vx, vy, vz)
  init(vx, vy, vz, spin = 0) {
    const J = this.rig.pts;
    const dt = 1 / 60;
    for (let i = 0; i < NJ; i++) {
      const o = i * 3;
      this.p[o] = J[o]; this.p[o + 1] = J[o + 1]; this.p[o + 2] = J[o + 2];
      // a little tumble: upper body moves a bit differently from the legs
      const up = (J[o + 1] - J[J_PEL * 3 + 1]);
      this.q[o] = J[o] - (vx * (1 - up * spin * 0.3)) * dt;
      this.q[o + 1] = J[o + 1] - vy * dt;
      this.q[o + 2] = J[o + 2] - (vz * (1 - up * spin * 0.3)) * dt;
    }
    this.calm = 0; this.settled = false; this.t = 0; this.ignoreCar = null;
  }
  push(i, vx, vy, vz) { const o = i * 3, dt = 1 / 60; this.q[o] -= vx * dt; this.q[o + 1] -= vy * dt; this.q[o + 2] -= vz * dt; }
  vel(i, out) { const o = i * 3; return out.set((this.p[o] - this.q[o]) * 60, (this.p[o + 1] - this.q[o + 1]) * 60, (this.p[o + 2] - this.q[o + 2]) * 60); }
  update(dt) {
    if (this.settled) return;
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= 1 / 60) { this.acc -= 1 / 60; this.step(1 / 60); if (this.settled) break; }
  }
  step(dt) {
    const p = this.p, q = this.q, S = this.S;
    this.t += dt;
    const g = 11.5 * dt * dt;
    let maxV = 0;
    for (let i = 0; i < NJ; i++) {
      const o = i * 3;
      const vx = (p[o] - q[o]) * 0.996, vy = (p[o + 1] - q[o + 1]) * 0.996, vz = (p[o + 2] - q[o + 2]) * 0.996;
      q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2];
      p[o] += vx; p[o + 1] += vy - g; p[o + 2] += vz;
      const sp = vx * vx + vy * vy + vz * vz; if (sp > maxV) maxV = sp;
      // (V65: groundAt: a body falling onto a road deck lands on it, not on the street under it)
      this.gh[i] = groundAt(p[o], p[o + 2], p[o + 1]);
    }
    for (let it = 0; it < 4; it++) {
      for (let li = 0; li < RD_LINKS.length; li++) {
        const L = RD_LINKS[li], a = L[0] * 3, b = L[1] * 3, rest = this.len[li] * S;
        const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
        if (L[4] && d >= rest) continue;
        const wa = RD_IM[L[0]], wb = RD_IM[L[1]];
        const k = (d - rest) / d / (wa + wb) * L[3];
        p[a] += dx * k * wa; p[a + 1] += dy * k * wa; p[a + 2] += dz * k * wa;
        p[b] -= dx * k * wb; p[b + 1] -= dy * k * wb; p[b + 2] -= dz * k * wb;
      }
      if (it === 3) this.hinges();
      for (let i = 0; i < NJ; i++) { const o = i * 3, floor = this.gh[i] + RD_R[i] * S; if (p[o + 1] < floor) p[o + 1] = floor; }
    }
    // ground friction, static scenery, cars, water
    let impact = 0;
    const st = Vehicles._st;
    for (let i = 0; i < NJ; i++) {
      const o = i * 3, r = RD_R[i] * S;
      if (p[o + 1] <= this.gh[i] + r + 0.004) {
        const vy = q[o + 1] - p[o + 1];
        if (vy > impact) impact = vy;
        q[o] = p[o] - (p[o] - q[o]) * 0.72; q[o + 2] = p[o + 2] - (p[o + 2] - q[o + 2]) * 0.72;
        if (q[o + 1] < p[o + 1]) q[o + 1] = p[o + 1] - (p[o + 1] - q[o + 1]) * 0.2;
      }
      st.x = p[o]; st.z = p[o + 2];
      if ((i === J_PEL || i === J_NECK || i === J_HEAD || i >= J_KNL || i === J_WRL || i === J_WRR) && resolveCircle(st, r + 0.04, p[o + 1] - r, null)) {
        p[o] = st.x; p[o + 2] = st.z;
        q[o] = p[o] - (p[o] - q[o]) * 0.4; q[o + 2] = p[o + 2] - (p[o + 2] - q[o + 2]) * 0.4;
      }
      const ws = waterSurfaceAt(p[o], p[o + 2]);
      if (p[o + 1] < ws) { q[o] = lerp(q[o], p[o], 0.08); q[o + 2] = lerp(q[o + 2], p[o + 2], 0.08); q[o + 1] = lerp(q[o + 1], p[o + 1], 0.12) - 0.012 * dt * 60 * (i === J_NECK || i === J_PEL ? 1 : 0.4); }
    }
    this.collideCars(dt);
    if (impact * 60 > 3.5 && this.t - this.impactT > 0.25) { this.impactT = this.t; this.lastImpact = impact * 60; if (this.onImpact) this.onImpact(impact * 60); }
    // settle once everything has nearly stopped
    if (maxV < (0.22 * dt) ** 2) this.calm += dt; else this.calm = 0;
    if (this.calm > 0.45 || this.t > 12) this.settled = true;
  }
  // knees bend forward, elbows bend the natural way
  hinges() {
    const p = this.p;
    const P = i => _rv.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    _rx.copy(P(J_HIL)).sub(P(J_HIR));
    _ry.copy(P(J_NECK)).sub(P(J_PEL));
    _rz.crossVectors(_rx, _ry).normalize();         // pelvis forward
    _rx.copy(P(J_SHL)).sub(P(J_SHR));
    _rz2.crossVectors(_rx, _ry).normalize();        // chest forward
    const fix = (a, m, b, dir, sign, amt) => {
      const mx = (p[a * 3] + p[b * 3]) / 2, my = (p[a * 3 + 1] + p[b * 3 + 1]) / 2, mz = (p[a * 3 + 2] + p[b * 3 + 2]) / 2;
      const d = ((p[m * 3] - mx) * dir.x + (p[m * 3 + 1] - my) * dir.y + (p[m * 3 + 2] - mz) * dir.z) * sign;
      if (d >= amt) return;
      const k = (amt - d) * sign * 0.5;
      p[m * 3] += dir.x * k; p[m * 3 + 1] += dir.y * k; p[m * 3 + 2] += dir.z * k;
      p[a * 3] -= dir.x * k * 0.25; p[a * 3 + 1] -= dir.y * k * 0.25; p[a * 3 + 2] -= dir.z * k * 0.25;
      p[b * 3] -= dir.x * k * 0.25; p[b * 3 + 1] -= dir.y * k * 0.25; p[b * 3 + 2] -= dir.z * k * 0.25;
    };
    fix(J_HIL, J_KNL, J_ANL, _rz, 1, 0.01); fix(J_HIR, J_KNR, J_ANR, _rz, 1, 0.01);
    fix(J_SHL, J_ELL, J_WRL, _rz2, -1, 0.0); fix(J_SHR, J_ELR, J_WRR, _rz2, -1, 0.0);
  }
  collideCars(dt) {
    const p = this.p, q = this.q, S = this.S;
    const px0 = p[J_PEL * 3], pz0 = p[J_PEL * 3 + 2];
    for (const v of Vehicles.list) {
      if (v === this.ignoreCar && this.t < this.ignoreT) continue;
      const cx = v.cx, cz = v.cz;
      if ((px0 - cx) ** 2 + (pz0 - cz) ** 2 > (v.radius + 1.6) ** 2) continue;
      const T = v.t, sh = Math.sin(v.h), ch = Math.cos(v.h), hx = T.Wd / 2, hz = T.L / 2, prof = v.model.top;
      for (let i = 0; i < NJ; i++) {
        const o = i * 3, r = RD_R[i] * S * 0.8;
        const dx = p[o] - cx, dz = p[o + 2] - cz;
        const lx = dx * ch - dz * sh, lz = dx * sh + dz * ch;
        if (lx > hx + r || lx < -hx - r || lz > hz + r || lz < -hz - r) continue;
        const ti = clamp(Math.round((lz + hz) / T.L * (prof.length - 1)), 0, prof.length - 1);
        const top = v.y + prof[ti];
        const py = p[o + 1];
        if (py > top + r || py < v.y + 0.12) continue;
        const pxp = hx + r - Math.abs(lx), pzp = hz + r - Math.abs(lz), pyp = top + r - py;
        // car velocity at this point
        const rx = p[o] - v.x, rz = p[o + 2] - v.z;
        const cvx = v.vx + v.w * rz, cvz = v.vz - v.w * rx;
        let nx = 0, nz = 0;
        if (pyp < pxp && pyp < pzp) {
          p[o + 1] = top + r;
          // ride along on the bonnet / roof
          const vx = (p[o] - q[o]) / dt, vz = (p[o + 2] - q[o + 2]) / dt;
          q[o] = p[o] - lerp(vx, cvx, 0.25) * dt; q[o + 2] = p[o + 2] - lerp(vz, cvz, 0.25) * dt;
          if (q[o + 1] < p[o + 1]) q[o + 1] = p[o + 1];
          continue;
        }
        if (pxp < pzp) { const s = lx > 0 ? 1 : -1; nx = ch * s; nz = -sh * s; p[o] += nx * pxp; p[o + 2] += nz * pxp; }
        else { const s = lz > 0 ? 1 : -1; nx = sh * s; nz = ch * s; p[o] += nx * pzp; p[o + 2] += nz * pzp; }
        const vx = (p[o] - q[o]) / dt, vz = (p[o + 2] - q[o + 2]) / dt;
        const vn = vx * nx + vz * nz, cn = cvx * nx + cvz * nz;
        if (vn < cn) {
          const dv = cn - vn;
          q[o] -= nx * dv * dt; q[o + 2] -= nz * dv * dt;
          // a car scooping a body up: lift with the bumper
          if (Math.abs(cn) > 4 && i >= J_KNL) q[o + 1] -= Math.min(4, Math.abs(cn) * 0.22) * dt;
          const share = 5 / T.mass;
          v.vx -= nx * dv * share; v.vz -= nz * dv * share;
        }
      }
    }
  }
  // world matrices for drawing, straight from the particles
  writeRig() {
    const p = this.p, rig = this.rig, W = rig.w, S = this.S;
    const P = (i, out) => out.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
    const a = _ra, b = _rb, up = _rc, left = _rd, fwd = _re, cfwd = _rf, cup = _rg;
    // pelvis frame
    P(J_HIL, a); P(J_HIR, b); left.subVectors(a, b);
    P(J_NECK, a); P(J_PEL, b); up.subVectors(a, b);
    fwd.crossVectors(left, up).normalize();
    frameFrom(W[0], b, up, fwd, S);
    // torso
    _rh.copy(up).normalize().multiplyScalar(0.08 * S).add(b);
    P(J_SHL, a); P(J_SHR, b); left.subVectors(a, b);
    P(J_NECK, a); cup.subVectors(a, _rh);
    cfwd.crossVectors(left, cup).normalize();
    frameFrom(W[1], _rh, cup, cfwd, S);
    // head
    P(J_HEAD, a); P(J_NECK, b); up.subVectors(a, b);
    frameFrom(W[2], b, up, cfwd, S); W[3].copy(W[2]); W[4].copy(W[2]);
    // limbs: joint -> next joint
    const limb = (m, j0, j1, ref) => { P(j0, a); P(j1, b); up.subVectors(a, b); frameFrom(m, a, up, ref, S); };
    limb(W[5], J_SHL, J_ELL, cfwd); limb(W[6], J_SHR, J_ELR, cfwd);
    limb(W[7], J_ELL, J_WRL, cfwd); limb(W[8], J_ELR, J_WRR, cfwd);
    for (let i = 0; i < 2; i++) { W[9 + i].copy(W[7 + i]); const e = W[9 + i].elements; P(i ? J_WRR : J_WRL, a); e[12] = a.x; e[13] = a.y; e[14] = a.z; }
    limb(W[11], J_HIL, J_KNL, fwd); limb(W[12], J_HIR, J_KNR, fwd);
    limb(W[13], J_KNL, J_ANL, fwd); limb(W[14], J_KNR, J_ANR, fwd);
    for (let i = 0; i < 2; i++) { W[15 + i].copy(W[13 + i]); const e = W[15 + i].elements; P(i ? J_ANR : J_ANL, a); e[12] = a.x; e[13] = a.y; e[14] = a.z; }
    rig.pts.set(p);
  }
  // which way the body ended up, for picking a get-up
  facing() {
    const p = this.p;
    _ra.set(p[J_SHL * 3] - p[J_SHR * 3], p[J_SHL * 3 + 1] - p[J_SHR * 3 + 1], p[J_SHL * 3 + 2] - p[J_SHR * 3 + 2]);
    _rb.set(p[J_NECK * 3] - p[J_PEL * 3], p[J_NECK * 3 + 1] - p[J_PEL * 3 + 1], p[J_NECK * 3 + 2] - p[J_PEL * 3 + 2]);
    _rc.crossVectors(_ra, _rb);
    const back = _rc.y > 0; // chest up
    const hx = p[J_NECK * 3] - p[J_PEL * 3], hz = p[J_NECK * 3 + 2] - p[J_PEL * 3 + 2];
    return { back, h: back ? Math.atan2(-hx, -hz) : Math.atan2(hx, hz), x: p[J_PEL * 3], z: p[J_PEL * 3 + 2] };
  }
}
const _ra = new THREE.Vector3(), _rb = new THREE.Vector3(), _rc = new THREE.Vector3(), _rd = new THREE.Vector3(), _re = new THREE.Vector3(), _rf = new THREE.Vector3(), _rg = new THREE.Vector3(), _rh = new THREE.Vector3();
const _fx = new THREE.Vector3(), _fy = new THREE.Vector3(), _fz = new THREE.Vector3();
// matrix with origin o, +Y along `y`, +Z as close to `zRef` as possible (X = Y x Z), uniform scale S
function frameFrom(m, o, y, zRef, S) {
  _fy.copy(y).normalize();
  _fx.crossVectors(_fy, zRef);
  if (_fx.lengthSq() < 1e-6) _fx.crossVectors(_fy, _fz.set(0, 0, 1));
  if (_fx.lengthSq() < 1e-6) _fx.set(1, 0, 0);
  _fx.normalize();
  _fz.crossVectors(_fx, _fy);
  const e = m.elements;
  e[0] = _fx.x * S; e[1] = _fx.y * S; e[2] = _fx.z * S; e[3] = 0;
  e[4] = _fy.x * S; e[5] = _fy.y * S; e[6] = _fy.z * S; e[7] = 0;
  e[8] = _fz.x * S; e[9] = _fz.y * S; e[10] = _fz.z * S; e[11] = 0;
  e[12] = o.x; e[13] = o.y; e[14] = o.z; e[15] = 1;
}
