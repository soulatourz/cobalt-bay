// ============================================================
// V70: live music at Eastgate Stadium. On the nights there's no game (Monday, Tuesday and Thursday) a band plays
// the stadium: a stage goes up at the west end over the goal, a black floor over the grass, a sound desk out on
// the floor, a barrier at the front, the lights on the trusses.
// Doors at seven: the fans come in through the tunnels (in the band's T-shirts), the floor and the stands fill,
// music on the speakers. At eight the support act plays three songs; at nine the lights go down, the intro, and
// the headliner walks on: eight songs, off, the crowd calls them back with their phone lights up, two more, the
// bows, confetti and fireworks, the house lights, and everyone heads home.
// You: a ticket from the stewards at a gate ($85), the merch stand and the bar outside the south gate, and the
// show from wherever you like on the floor (the crowd makes room as you go through). E on the floor watches it
// like the concert film (the camera cuts between the band, the crowd and the stage); the big screens either side
// of the stage show the camera's close-ups. While you're in the bowl for the music the evening goes by slower,
// so you hear the songs. Right at the barrier at the end, a pick or the setlist might come your way.
// Every act's songs are made up here from its style, the same each night they play.
// ============================================================
const GIG = (() => {
  const S = STADIUM, cx = S.cx, cz = S.cz;
  return {
    days: [0, 1, 3],                       // Monday, Tuesday, Thursday (0 is Monday): the nights with no game
    doors: 19, leave: 23.5, ticket: 85, tee: 35, drink: 9, slow: 0.2,
    cx, cz,
    // the stage: over the west goal (whose crossbar is 2.44 m up, under the deck), the front at x1
    stage: { x0: cx - 40.6, x1: cx - 27, hz: 15, deck: 2.7, roof: 15.5 },
    barrier: cx - 24.6,
    floor: { x0: cx - 24.2, x1: cx + 24, hz: 21 },
    foh: { x: cx + 8, z: cz, hw: 2.4 },
    // outside the south gate: the merch stand and the bar
    merch: { x: cx + 9, z: cz + S.in.hz + S.depth + 6 },
    bar: { x: cx - 9, z: cz + S.in.hz + S.depth + 6 },
  };
})();
// the headliners, turn and turn about, and the support acts
const GIG_ACTS = [
  { name: 'THE LOW TIDES', genre: 'rock', col: ['#ff4a24', '#ffb02a'], tee: '#16171a', fem: [false, false, false, false, false] },
  { name: 'NEON HARBOR', genre: 'synth', col: ['#ff2a9a', '#2ad8ff'], tee: '#1d2433', fem: [true, false, true, false, false] },
  { name: 'MARA VALE', genre: 'pop', col: ['#ffd23a', '#ff5ab8'], tee: '#f2efe6', fem: [true, false, true, true, false] },
  { name: 'IRON PELICANS', genre: 'rock', col: ['#e8f0ff', '#3a7aff'], tee: '#3a3d42', fem: [false, true, false, false, false] },
  { name: 'SOLSTICE BLOCK', genre: 'electro', col: ['#8a3aff', '#2affb0'], tee: '#16171a', fem: [false, false, false, true, false] },
];
const GIG_SUPPORT = [
  { name: 'PAPER MOONS', genre: 'pop', col: ['#7ab8ff', '#f2efe6'], fem: [true, false, false] },
  { name: 'THE QUIET HOURS', genre: 'rock', col: ['#ffb02a', '#ff6a3a'], fem: [false, false, true] },
  { name: 'CASSETTE SUMMER', genre: 'synth', col: ['#ff7ad8', '#7af0ff'], fem: [true, true, false] },
  { name: 'LAMPLIGHT CLUB', genre: 'rock', col: ['#f2e0a0', '#e86a2a'], fem: [false, false, false] },
];
const GIG_TITLES = {
  rock: ['Saltwater Engine', 'Northbound', 'Static on the Line', 'Burn the Map', 'Harbor Lights', 'Paper Crown', 'Long Way Down', 'Last Ferry Home', 'Glasshouse', 'Run It Back', 'Rust & Gold', 'Overpass'],
  synth: ['Midnight Transit', 'Chrome Hearts', 'Afterglow', 'Signal Fire', 'Polaroid', 'Night Drive', 'Satellite', 'Slow Motion', 'Electric Tide', 'Rooftops', 'Velvet Hour', 'Mirage'],
  pop: ['Golden', 'Say It Twice', 'Summer Static', 'Heartbeat City', 'Fireflies', 'Bittersweet', 'All the Lights', 'Paper Planes', 'Stay a Little', 'Wildflower', 'Daydreamer', 'Sunday Best'],
  electro: ['Pulse', 'Ignition', 'Higher Ground', 'Prism', 'Gravity', 'Strobe Life', 'Breathe In', 'Voltage', 'Horizon', 'Kinetic', 'Lift Off', 'Bloom'],
};
// how each style plays: tempo range, how often in a minor key, flames on the choruses
const GIG_STYLE = {
  rock: { bpm: [124, 152], minor: 0.55, pyro: true },
  synth: { bpm: [100, 116], minor: 0.7, pyro: false },
  pop: { bpm: [100, 122], minor: 0.3, pyro: true },
  electro: { bpm: [124, 129], minor: 0.6, pyro: true },
};
const GIG_SAY = {
  hello: ['Good evening, Cobalt Bay!', 'Cobalt Bay! Are you ready?', 'How are we doing tonight, Cobalt Bay?'],
  mid: ['Thank you! This next one\'s an old one.', 'Make some noise!', 'You sound amazing tonight.', 'This one\'s from the new record.', 'Let me hear you sing this one.', 'Everybody jump!'],
  ballad: ['Put your lights up for this one.', 'Let\'s slow it down for a minute.'],
  bye: ['Thank you so much. Goodnight!', 'You\'ve been incredible.'],
  encore: ['You want one more?', 'We\'re not done yet!'],
  last: ['Goodnight, Cobalt Bay! Get home safe!', 'Thank you, Cobalt Bay! We love you!'],
  support: ['Hi, we\'re {n}. Thanks for coming early!', 'Thank you! We\'re {n}.'],
};
// the evening, in minutes from the doors opening at seven
const GIG_SEGS = (() => {
  const L = [];
  const add = (kind, len, o = {}) => { const a = L.length ? L[L.length - 1].b : 0; L.push(Object.assign({ kind, a, b: a + len }, o)); };
  add('doors', 59);
  add('walkon', 1, { who: 'sup' });
  for (let k = 0; k < 3; k++) { add('song', 9, { who: 'sup', k }); add(k < 2 ? 'gap' : 'bye', 2, { who: 'sup', k }); }
  add('change', 25);
  add('intro', 2, { who: 'head' });
  for (let k = 0; k < 8; k++) { add('song', 10, { who: 'head', k }); if (k < 7) add('gap', 1.5, { who: 'head', k }); }
  add('off', 4, { who: 'head' });
  add('song', 10, { who: 'head', k: 8 }); add('gap', 1.5, { who: 'head', k: 8 });
  add('song', 10, { who: 'head', k: 9 });
  add('finale', 4, { who: 'head' });
  add('after', (GIG.leave - GIG.doors) * 60 - L[L.length - 1].b);
  return L;
})();
// on stage: who stands where (the singer front and centre, guitar and bass either side, the drums up on the
// riser, the keys to one side), in the stage's own terms: f forward from the back wall, s across (+ is south)
const GIG_SLOTS = [
  { role: 'sing', f: 11.0, s: 0 },
  { role: 'gtr', f: 9.6, s: -5.6 },
  { role: 'bass', f: 9.6, s: 5.6 },
  { role: 'drums', f: 3.9, s: 0 },
  { role: 'keys', f: 6.5, s: -9.2 },
];
// poses for the band and for you (arms up)
POSES.gigSing = mkPose({ aFl1: -1.3, aAb1: 0.15, eFl1: -2.05, aFl0: -0.3, aAb0: 0.3, eFl0: -0.5, nX: -0.12 });
POSES.gigBelt = mkPose({ aFl1: -1.35, aAb1: 0.12, eFl1: -2.0, aFl0: -2.7, aAb0: 0.55, eFl0: -0.15, nX: -0.35, bodyPitch: -0.12 });
POSES.gigGtr = mkPose({ aFl0: -0.95, aAb0: 0.6, eFl0: -1.05, aFl1: -0.5, aAb1: -0.12, eFl1: -1.25, nX: 0.28 });
POSES.gigGtr2 = mkPose({ aFl0: -0.95, aAb0: 0.6, eFl0: -1.05, aFl1: -0.7, aAb1: -0.12, eFl1: -0.8, nX: 0.36, kFl0: 0.18, kFl1: 0.18, hipY: -0.04 });
POSES.gigDrum = mkPose({ ground: 0, hipY: 0.6, bodyPitch: 0.1, lFl0: -1.4, lAb0: 0.3, kFl0: 1.45, lFl1: -1.4, lAb1: 0.3, kFl1: 1.45, aFl0: -0.75, aAb0: 0.3, eFl0: -1.1, aFl1: -0.75, aAb1: 0.3, eFl1: -1.1 });
POSES.gigDrum2 = mkPose({ ground: 0, hipY: 0.6, bodyPitch: 0.14, lFl0: -1.4, lAb0: 0.3, kFl0: 1.45, lFl1: -1.4, lAb1: 0.3, kFl1: 1.45, aFl0: -1.25, aAb0: 0.4, eFl0: -0.55, aFl1: -0.5, aAb1: 0.2, eFl1: -1.35 });
POSES.gigKeys = mkPose({ aFl0: -0.75, aAb0: 0.1, eFl0: -1.0, aFl1: -0.75, aAb1: 0.1, eFl1: -1.0, bodyPitch: 0.18, nX: 0.32 });
POSES.gigBow = mkPose({ bodyPitch: 0.9, nX: 0.3, aFl0: -0.2, aFl1: -0.2, eFl0: -0.2, eFl1: -0.2 });
POSES.gigWave = mkPose({ aFl1: -2.8, aAb1: 0.35, eFl1: -0.25, aFl0: -0.2, eFl0: -0.3 });
POSES.gigCheer = mkPose({ aFl0: -2.85, aAb0: 0.35, eFl0: -0.2, aFl1: -2.85, aAb1: 0.35, eFl1: -0.2, nX: -0.25 });
const _gigV = new THREE.Vector3(), _gigV2 = new THREE.Vector3(), _gigM = new THREE.Matrix4();

const Concert = {
  built: false, band: [], bandWho: '', ticketDay: -1, fans: [], fanT: 0, lastSeg: null, said: 0, flood: 1, excite: 0,
  energy: 0, beat: 0, watching: false, shot: 0, shotT: 0, toastDay: -1, coloursDay: -1, souvenirDay: -1, seenDay: -1,
  // ---------- the calendar ----------
  isDay(day = Save.d.day || 0) { return GIG.days.includes(((day % 7) + 7) % 7); },
  head(day = Save.d.day || 0) {
    const wd = ((day % 7) + 7) % 7, wk = Math.floor(day / 7), i = Math.max(0, GIG.days.indexOf(wd));
    return GIG_ACTS[(((wk * 3 + i) % GIG_ACTS.length) + GIG_ACTS.length) % GIG_ACTS.length];
  },
  support(day = Save.d.day || 0) { return GIG_SUPPORT[(((day * 3 + 1) % GIG_SUPPORT.length) + GIG_SUPPORT.length) % GIG_SUPPORT.length]; },
  // where the evening is: the segment, how far into it (u), the minutes since the doors opened
  at(h = Time.hour) {
    if (!this.isDay() || h < GIG.doors || h >= GIG.leave) return { on: false, kind: 'off', m: 0, u: 0 };
    const m = (h - GIG.doors) * 60;
    for (const s of GIG_SEGS) if (m < s.b) return { on: true, seg: s, kind: s.kind, who: s.who, k: s.k, u: (m - s.a) / (s.b - s.a), m };
    return { on: false, kind: 'off', m, u: 0 };
  },
  // the act on stage (or due on) in that part of the evening
  actOf(st) { return st.who === 'sup' || (st.m < 93) ? this.support() : this.head(); },
  // the music's playing (or the band's on): the clock slows for you in the bowl
  live(st) { return st.on && st.kind !== 'doors' && st.kind !== 'change' && st.kind !== 'after'; },
  hasTicket() { return this.ticketDay === (Save.d.day || 0); },
  inBowl(x = Player.x, z = Player.z) { return inStadiumBowl(x, z); },
  onFloor(x = Player.x, z = Player.z) { const F = GIG.floor; return x > F.x0 && x < F.x1 && Math.abs(z - GIG.cz) < F.hz; },
  // ---------- the songs: made up from the act's style, seeded from its name ----------
  songs(A) {
    if (A._songs) return A._songs;
    let seed = 7;
    for (const ch of A.name) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
    const R = mulberry32(seed), G = GIG_STYLE[A.genre], titles = GIG_TITLES[A.genre].slice();
    for (let i = titles.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [titles[i], titles[j]] = [titles[j], titles[i]]; }
    const MIN = [[0, 5, 2, 6], [0, 3, 4, 0], [0, 6, 5, 6], [5, 6, 0, 0], [0, 2, 6, 3], [0, 5, 3, 4]];
    const MAJ = [[0, 4, 5, 3], [0, 5, 3, 4], [3, 4, 0, 5], [0, 3, 0, 4], [5, 3, 0, 4], [0, 4, 3, 3]];
    // a two-bar phrase of eighth notes: rests and scale steps, wandering from where it starts
    const mel = (dense, hi) => {
      const out = []; let d = hi ? 4 : 2;
      for (let i = 0; i < 16; i++) {
        if (R() > dense || (i % 8 === 7 && R() < 0.7)) { out.push(null); continue; }
        d = clamp(d + Math.round((R() - 0.5) * 3.2), 0, hi ? 9 : 7);
        const len = R() < (hi ? 0.4 : 0.25) ? 2 : 1;
        out.push({ d, len });
        if (len === 2) { out.push(null); i++; }
      }
      return out;
    };
    const L = [];
    for (let i = 0; i < 10; i++) {
      const ballad = A.who !== 'sup' && i === 5, minor = R() < G.minor, P = minor ? MIN : MAJ;
      L.push({ title: titles[i % titles.length], genre: A.genre, ballad, minor,
        bpm: ballad ? 70 + Math.floor(R() * 10) : G.bpm[0] + Math.floor(R() * (G.bpm[1] - G.bpm[0] + 1)),
        root: 40 + Math.floor(R() * 8), vp: P[Math.floor(R() * P.length)], cp: P[Math.floor(R() * P.length)],
        vm: mel(ballad ? 0.5 : 0.62, false), cm: mel(ballad ? 0.6 : 0.78, true), pyro: G.pyro && !ballad, mode: Math.floor(R() * 4) });
    }
    return (A._songs = L);
  },
  songOf(st) { if (st.kind !== 'song') return null; const A = this.actOf(st); return this.songs(A)[st.k]; },
  // the parts of a song, by how far into it
  section(u) {
    return u < 0.06 ? 'intro' : u < 0.24 ? 'verse' : u < 0.3 ? 'pre' : u < 0.44 ? 'chorus' : u < 0.56 ? 'verse' : u < 0.62 ? 'pre' : u < 0.74 ? 'chorus' : u < 0.82 ? 'bridge' : u < 0.95 ? 'chorus' : 'end';
  },
  // ---------- set up: the stage and all that goes with it, hidden till a concert night ----------
  init() {
    const S = STADIUM, G = GIG, St = G.stage, Y = CURB, cz = G.cz, D = St.deck, top = Y + D;
    this.Y = Y; this.top = top;
    const B = new PBRBuilder(), glow = new PBRBuilder();
    const black = _c('#141416'), steel = _c('#3a3d42'), grey = _c('#5a6068'), alu = _c('#a8adb4'), wood = _c('#3a2a1e'), skin = _c('#202226');
    const met = RM.metal, dark = RM.dark;
    // the deck, its skirt, the steps up at the back
    B.box(St.x0, St.x1, Y, top, cz - St.hz, cz + St.hz, black, RM.fabric);
    B.box(St.x0, St.x0 + 3, Y, Y + D * 0.5, cz - St.hz - 2.2, cz - St.hz, steel, met);
    // the four towers, the roof, the trusses for the lights
    for (const x of [St.x0 + 0.4, St.x1 - 0.4]) for (const sd of [-1, 1]) B.box(x - 0.3, x + 0.3, Y, Y + St.roof, cz + sd * (St.hz + 0.6) - 0.3, cz + sd * (St.hz + 0.6) + 0.3, alu, met);
    B.box(St.x0 - 0.2, St.x1 + 0.6, Y + St.roof, Y + St.roof + 1.1, cz - St.hz - 1.2, cz + St.hz + 1.2, black, RM.fabric);
    for (const x of [St.x1 - 0.3, St.x1 - 5.5, St.x0 + 4]) B.box(x - 0.3, x + 0.3, Y + St.roof - 0.9, Y + St.roof - 0.3, cz - St.hz - 0.6, cz + St.hz + 0.6, alu, met);
    // the wings either side: scaffold walls in black mesh, hiding the backstage
    for (const sd of [-1, 1]) B.box(St.x0, St.x1 - 2.4, Y, Y + St.roof, cz + sd * (St.hz + 1.0) - 0.15, cz + sd * (St.hz + 1.0) + 0.15, skin, RM.fabric);
    // the PA: a line of speakers hung each side, curving at the bottom
    for (const sd of [-1, 1]) for (let i = 0; i < 11; i++) {
      const y1 = Y + St.roof - 1.6 - i * 0.62, x = St.x1 + 0.4 + i * i * 0.012, zc = cz + sd * (St.hz + 2.6);
      B.box(x - 0.55, x + 0.55, y1 - 0.58, y1, zc - 0.85, zc + 0.85, black, dark);
    }
    // subs on the floor below the PA, and the wedges at the front of the deck
    for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) B.box(St.x1 + 0.2, St.x1 + 1.5, Y + i * 0.75, Y + i * 0.75 + 0.72, cz + sd * (St.hz + 1.7), cz + sd * (St.hz + 3.4), black, dark);
    for (const s of [-5.6, 0, 5.6]) B.obox(St.x1 - 0.7, cz + s, 0.55, 0.8, top, top + 0.38, Math.PI / 2, black, dark);
    // the drum riser and the kit on it, the amps, the keyboard on its stand, the mic stand
    const rx = St.x0 + 3.9, rz = cz;
    B.box(rx - 2.2, rx + 2.2, top, top + 0.6, rz - 2.4, rz + 2.4, black, RM.fabric);
    const ry = top + 0.6;
    B.cyl(rx + 0.15, rz - 1.25, 0.18, 0.18, ry, ry + 0.55, steel, met, 8);        // the stool's post
    B.cyl(rx + 0.15, rz - 1.25, 0.2, 0.2, ry + 0.52, ry + 0.6, black, dark, 10);
    // (each drum: a lacquered shell, chrome hoops top and bottom, lugs round it, a coated white head)
    const chrome = _c('#a8acb0'), bronze = _c('#7a5a22');
    const drum = (x, z, r, y0, y1, c) => {
      B.cyl(x, z, r, r, y0, y1, c, RM.paint, 18);
      for (const y of [y0, y1 - 0.02]) B.cyl(x, z, r + 0.012, r + 0.012, y, y + 0.025, chrome, met, 18);
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; B.box(x + Math.cos(a) * (r + 0.01) - 0.01, x + Math.cos(a) * (r + 0.01) + 0.01, (y0 + y1) / 2 - 0.04, (y0 + y1) / 2 + 0.04, z + Math.sin(a) * (r + 0.01) - 0.01, z + Math.sin(a) * (r + 0.01) + 0.01, chrome, met); }
      B.cyl(x, z, r * 0.98, r * 0.98, y1, y1 + 0.006, _c('#8a8680'), RM.fabric, 18);
      // (the stand under a drum that isn't on the floor)
      if (y0 > ry + 0.05) B.cyl(x, z, 0.012, 0.012, ry, y0, chrome, met, 5);
    };
    // (the bass drum lies on its side, its head to the audience)
    const kick = new THREE.CylinderGeometry(0.3, 0.3, 0.42, 16).rotateZ(Math.PI / 2);
    this.kickGeo = kick;
    drum(rx + 0.9, rz - 0.75, 0.17, ry + 0.48, ry + 0.64, _c('#b8323a'));   // the snare on its stand
    drum(rx + 1.05, rz - 0.05, 0.14, ry + 0.72, ry + 0.92, _c('#b8323a'));  // the toms over the bass drum
    drum(rx + 1.05, rz - 0.55, 0.14, ry + 0.72, ry + 0.92, _c('#b8323a'));
    drum(rx + 0.6, rz + 0.55, 0.22, ry + 0.06, ry + 0.56, _c('#b8323a'));   // the floor tom, on its legs
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; B.cyl(rx + 0.6 + Math.cos(a) * 0.24, rz + 0.55 + Math.sin(a) * 0.24, 0.01, 0.01, ry, ry + 0.4, chrome, met, 4); }
    // the cymbals: bronze, thin, a little domed, on their stands; the hi-hat a pair by the snare
    const cym = (x, z, y, r) => { B.cyl(x, z, 0.012, 0.012, ry, ry + y, chrome, met, 5); B.geo(new THREE.ConeGeometry(r, 0.05, 24, 1, true), new THREE.Matrix4().makeTranslation(x, ry + y + 0.02, z), bronze, met); B.geo(new THREE.ConeGeometry(r, 0.03, 24, 1, true).rotateX(Math.PI), new THREE.Matrix4().makeTranslation(x, ry + y - 0.005, z), bronze, met); };
    cym(rx + 1.35, rz + 0.65, 1.45, 0.25); cym(rx + 1.3, rz - 1.0, 1.5, 0.22); cym(rx + 0.6, rz + 1.05, 1.3, 0.28);
    cym(rx + 1.2, rz - 1.25, 0.95, 0.18); cym(rx + 1.2, rz - 1.25, 0.92, 0.18);
    for (const sd of [-1, 1]) {
      const az = cz + sd * 6.2, ax = St.x0 + 2.4;
      B.box(ax - 0.3, ax + 0.3, top, top + 0.75, az - 0.55, az + 0.55, black, dark);
      B.box(ax - 0.3, ax + 0.3, top + 0.75, top + 1.35, az - 0.55, az + 0.55, black, dark);
      glow.box(ax + 0.31, ax + 0.32, top + 1.22, top + 1.3, az - 0.45, az + 0.45, _c('#d8c8a0'), [0, 0]);
    }
    const kx = St.x0 + 7.3, kz = cz - 9.2;
    B.box(kx - 0.04, kx + 0.04, top, top + 0.8, kz - 0.5, kz + 0.5, steel, met);
    B.box(kx - 0.22, kx + 0.22, top + 0.8, top + 0.88, kz - 0.65, kz + 0.65, black, RM.plastic);
    glow.box(kx - 0.16, kx + 0.12, top + 0.881, top + 0.89, kz - 0.6, kz + 0.6, _c('#f2efe6'), [0, 0]);
    const mx = St.x0 + 11.6;
    B.cyl(mx, cz, 0.13, 0.13, top, top + 0.02, black, dark, 10);
    B.cyl(mx, cz, 0.012, 0.012, top, top + 1.55, black, met, 5);
    // the barrier along the front, the security pit behind it
    const bx = G.barrier;
    for (let z = -St.hz; z <= St.hz; z += 2) B.box(bx - 0.05, bx + 0.05, Y, Y + 1.2, cz + z - 0.05, cz + z + 0.05, alu, met);
    B.box(bx - 0.06, bx + 0.06, Y + 1.12, Y + 1.24, cz - St.hz, cz + St.hz, alu, met);
    B.box(bx - 0.5, bx + 0.02, Y, Y + 0.06, cz - St.hz, cz + St.hz, alu, met);
    // the sound desk out on the floor: a platform under a black roof
    const F = G.foh;
    B.box(F.x - F.hw, F.x + F.hw, Y, Y + 0.45, F.z - F.hw, F.z + F.hw, black, RM.fabric);
    B.box(F.x - 1.6, F.x + 1.2, Y + 0.45, Y + 1.25, F.z - 1.8, F.z + 1.8, steel, dark);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(F.x + sx * F.hw - 0.08, F.x + sx * F.hw + 0.08, Y, Y + 3.4, F.z + sz * F.hw - 0.08, F.z + sz * F.hw + 0.08, alu, met);
    B.box(F.x - F.hw - 0.2, F.x + F.hw + 0.2, Y + 3.4, Y + 3.55, F.z - F.hw - 0.2, F.z + F.hw + 0.2, black, RM.fabric);
    glow.box(F.x - 1.4, F.x + 1.0, Y + 1.251, Y + 1.26, F.z - 1.6, F.z + 1.6, _c('#4a7ab8'), [0, 0]);
    // the merch stand and the bar outside the south gate
    for (const [P, col] of [[G.merch, _c('#16171a')], [G.bar, _c('#7a1c26')]]) {
      B.box(P.x - 2.6, P.x + 2.6, Y, Y + 1.05, P.z - 0.45, P.z + 0.45, col, RM.paint);
      B.box(P.x - 2.7, P.x + 2.7, Y + 1.05, Y + 1.12, P.z - 0.55, P.z + 0.55, _c('#e8e6e0'), RM.plastic);
      B.box(P.x - 2.6, P.x + 2.6, Y, Y + 2.7, P.z - 2.45, P.z - 2.3, col, RM.paint);
      for (const sx of [-2.55, 2.55]) for (const sz of [-2.4, 0.4]) B.box(P.x + sx - 0.06, P.x + sx + 0.06, Y, Y + 2.9, P.z + sz - 0.06, P.z + sz + 0.06, alu, met);
      B.box(P.x - 2.8, P.x + 2.8, Y + 2.9, Y + 3.0, P.z - 2.6, P.z + 0.8, _c('#16171a'), RM.fabric);
    }
    // (on the merch stand's back wall: the shirts, hung up)
    // (the printed shirts go up on the wall below, as pictures, once the band's known)
    // (on the bar: taps and cups)
    for (let k = 0; k < 4; k++) B.cyl(G.bar.x - 1.2 + k * 0.8, G.bar.z - 0.2, 0.04, 0.04, Y + 1.12, Y + 1.5, alu, met, 6);
    const mat = Stadium.lit(pbrMaterial({ key: 'gig' }), 0.4);
    const mesh = this.mesh = new THREE.Mesh(B.build(), mat);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
    this.kickMesh = new THREE.Mesh(kick, gigLit(new THREE.MeshStandardMaterial({ color: 0x8a1c22, roughness: 0.4 }), 0.3));
    this.kickMesh.position.set(rx + 1.25, ry + 0.3, rz - 0.3); this.kickMesh.visible = false; scene.add(this.kickMesh);
    this.glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.glowMesh = new THREE.Mesh(glow.build(), this.glowMat); this.glowMesh.visible = false; scene.add(this.glowMesh);
    // the floor: black boards over the grass
    this.floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(G.floor.x1 - St.x1 + 1, G.floor.hz * 2 + 2).rotateX(-Math.PI / 2), gigLit(new THREE.MeshStandardMaterial({ map: makeGigFloor(), roughness: 0.9 }), 0.25));
    this.floorMesh.position.set((G.floor.x1 + St.x1) / 2, Y + 0.05, cz); this.floorMesh.receiveShadow = true; this.floorMesh.visible = false; scene.add(this.floorMesh);
    // the signs over the stands: the merch and the bar
    this.signs = [];
    for (const [P, text, bg] of [[G.merch, 'TOUR MERCH', '#16171a'], [G.bar, 'BAR', '#7a1c26']]) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 112;
      const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 512, 112); g.fillStyle = '#f2efe6'; g.font = '800 62px "Big Shoulders Display", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 60);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.8), new THREE.MeshBasicMaterial({ map: tex, color: 0xb0b0b0 }));
      sg.position.set(P.x, Y + 3.45, P.z + 0.82); sg.visible = false; scene.add(sg); this.signs.push(sg);
    }
    // the instruments the band carry: a guitar and a bass
    this.gtrMesh = makeGigGuitar('#c83a2a', false); this.bassMesh = makeGigGuitar('#16171a', true);
    for (const m of [this.gtrMesh, this.bassMesh]) { m.visible = false; scene.add(m); }
    this.buildLights();
    this.buildScreens();
    this.buildFloorCrowd();
    // (solid: the stage, the barrier, the sound desk, the stands outside; off when there's no concert)
    const box = (x0, x1, z0, z1, h) => { const b = { x0, x1, z0, z1, h, kind: 'solid', isBox: true, gig: h }; City.boxes.push(b); Grid.add(b, x0, z0, x1, z1); b.h = -50; return b; };
    this.boxes = [
      box(St.x0, St.x1, cz - St.hz - 2.2, cz + St.hz, top),
      box(St.x1, St.x1 + 1.6, cz - St.hz - 3.5, cz - St.hz + 0.2, Y + St.roof), box(St.x1, St.x1 + 1.6, cz + St.hz - 0.2, cz + St.hz + 3.5, Y + St.roof),
      box(bx - 0.1, bx + 0.1, cz - St.hz, cz + St.hz, Y + 1.24),
      box(F.x - F.hw, F.x + F.hw, F.z - F.hw, F.z + F.hw, Y + 3.5),
      box(G.merch.x - 2.6, G.merch.x + 2.6, G.merch.z - 0.45, G.merch.z + 0.45, Y + 1.12), box(G.merch.x - 2.6, G.merch.x + 2.6, G.merch.z - 2.45, G.merch.z - 2.3, Y + 2.7),
      box(G.bar.x - 2.6, G.bar.x + 2.6, G.bar.z - 0.45, G.bar.z + 0.45, Y + 1.12), box(G.bar.x - 2.6, G.bar.x + 2.6, G.bar.z - 2.45, G.bar.z - 2.3, Y + 2.7),
    ];
    // where the band stand, in the world
    this.slots = GIG_SLOTS.map(s => ({ role: s.role, x: St.x0 + s.f, z: cz + s.s, y: s.role === 'drums' ? top + 0.6 : top }));
    this.slots[3].x = St.x0 + 3.9 + 0.15; this.slots[3].z = cz - 1.25;
    this.backAt = { x: St.x0 + 1.4, z: cz - St.hz + 2.5 };
    this.au = null;
  },
  // ---------- the lights: moving heads on the trusses and along the front of the deck ----------
  buildLights() {
    const St = GIG.stage, Y = CURB, cz = GIG.cz, top = this.top;
    this.fix = [];
    const geo = new THREE.CylinderGeometry(2.4, 0.09, 1, 18, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    const headGeo = new THREE.BoxGeometry(0.42, 0.42, 0.5);
    const add = (x, y, z, row, i) => {
      const m = new THREE.ShaderMaterial({
        uniforms: { uCol: { value: new THREE.Color(1, 1, 1) }, uI: { value: 0 } },
        vertexShader: `varying float vV; varying vec3 vN; varying vec3 vP;
void main() { vV = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uCol; uniform float uI; varying float vV; varying vec3 vN; varying vec3 vP;
void main() { float e = abs(dot(normalize(vN), normalize(-vP))); float a = uI * pow(1.0 - vV, 1.6) * (0.25 + 0.75 * e * e) * 0.22; gl_FragColor = vec4(uCol * a, 1.0); }`,
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      });
      const beam = new THREE.Mesh(geo, m);
      beam.scale.set(1, 1, row === 2 ? 34 : 40); beam.frustumCulled = false; beam.visible = false; beam.renderOrder = 5;
      beam.position.set(x, y, z); scene.add(beam);
      const head = new THREE.Mesh(headGeo, new THREE.MeshBasicMaterial({ color: 0x111111 }));
      head.position.set(x, y, z); head.visible = false; scene.add(head);
      this.fix.push({ beam, head, row, i, x, y, z });
    };
    for (let i = 0; i < 14; i++) add(St.x1 - 0.3, Y + St.roof - 1.3, cz - 13 + i * 2, 0, i);     // the front truss
    for (let i = 0; i < 8; i++) add(St.x1 - 5.5, Y + St.roof - 1.3, cz - 12.25 + i * 3.5, 1, i);  // the middle truss
    for (let i = 0; i < 6; i++) add(St.x1 - 0.45, top + 0.25, cz - 12.5 + i * 5, 2, i);          // along the front of the deck
    // the wash: the one spotlight in the scene (Vehicles' spare), from the front truss onto the band
    this.wash = Vehicles.spot;
  },
  // ---------- the screens: the wall behind the band, and the two either side showing the camera ----------
  buildScreens() {
    const St = GIG.stage, top = this.top, cz = GIG.cz;
    const logo = document.createElement('canvas'); logo.width = 1024; logo.height = 256;
    this.logo = { c: logo, g: logo.getContext('2d'), tex: new THREE.CanvasTexture(logo), key: '' };
    this.logo.tex.colorSpace = THREE.SRGBColorSpace;
    this.wallU = { uT: { value: 0 }, uBeat: { value: 0 }, uE: { value: 0 }, uMode: { value: 2 }, uOn: { value: 0 }, uC1: { value: new THREE.Color() }, uC2: { value: new THREE.Color() }, uLogo: { value: this.logo.tex } };
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 10.4), new THREE.ShaderMaterial({ uniforms: this.wallU, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GIG_WALL_FS, fog: false }));
    wall.position.set(St.x0 + 0.62, top + 5.9, cz); wall.rotation.y = Math.PI / 2; wall.visible = false; scene.add(wall);
    this.wall = wall;
    // the side screens: 16:9, hung outside the PA, facing down the floor
    this.screenU = { uFeed: { value: null }, uOn: { value: 0 }, uLogo: { value: this.logo.tex }, uLive: { value: 0 } };
    const smat = new THREE.ShaderMaterial({ uniforms: this.screenU, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: GIG_SCREEN_FS, fog: false });
    this.screens = [];
    for (const sd of [-1, 1]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 6.3), smat);
      s.position.set(St.x1 + 1.2, top + 8.3, cz + sd * (St.hz + 7.6)); s.rotation.y = Math.PI / 2 + sd * 0.18; s.visible = false; scene.add(s);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.7, 11.6), new THREE.MeshStandardMaterial({ color: 0x0c0c0e, roughness: 0.8 }));
      frame.position.copy(s.position); frame.position.x -= 0.18; frame.rotation.y = sd * 0.18; frame.visible = false; scene.add(frame);
      this.screens.push(s, frame);
    }
  },
  drawLogo(A) {
    const L = this.logo; if (L.key === A.name) return;
    L.key = A.name;
    const g = L.g; g.clearRect(0, 0, 1024, 256);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const font = A.genre === 'synth' ? '"Courier New", monospace' : A.genre === 'pop' ? '"Pacifico", "Brush Script MT", cursive' : '"Big Shoulders Display", Impact, sans-serif';
    g.font = `800 150px ${font}`;
    const w = g.measureText(A.name).width, s = Math.min(1, 960 / w);
    g.save(); g.translate(512, 132); g.scale(s, 1); g.fillText(A.name, 0, 0); g.restore();
    L.tex.needsUpdate = true;
  },
  // ---------- the crowd on the floor: one instanced figure each, standing, all facing the stage ----------
  buildFloorCrowd() {
    const G = GIG, F = G.floor, St = G.stage, cz = G.cz, Y = CURB, R = mulberry32(7070);
    const spots = [];
    for (let x = F.x0 + 0.45; x < F.x1; x += 0.78) for (let z = -F.hz + 0.4; z < F.hz; z += 0.74) {
      const px = x + (R() - 0.5) * 0.4, pz = cz + z + (R() - 0.5) * 0.4;
      // (thick at the front, thinning out to the back; none in the sound desk)
      const k = (px - F.x0) / (F.x1 - F.x0), dens = k < 0.3 ? 0.92 : lerp(0.82, 0.2, (k - 0.3) / 0.7);
      if (R() > dens) continue;
      if (Math.abs(px - G.foh.x) < G.foh.hw + 0.8 && Math.abs(pz - G.foh.z) < G.foh.hw + 0.8) continue;
      // (a little thinner towards the sides, under the screens)
      if (Math.abs(pz - cz) > F.hz - 3 && R() < 0.4) continue;
      spots.push({ x: px, z: pz, k });
    }
    while (spots.length > 2600) spots.splice(Math.floor(R() * spots.length), 1);
    this.crowdSpots = spots;
    const P = [], N = [], part = [];
    const box = (x0, x1, y0, y1, z0, z1, id) => {
      const f = (a, b, c, d, n) => { for (const v of [a, b, c, a, c, d]) { P.push(...v); N.push(...n); part.push(id); } };
      f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
      f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
      f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
      f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
      f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    };
    box(-0.16, 0.16, 0.0, 0.86, -0.1, 0.1, 0);
    box(-0.2, 0.2, 0.84, 1.42, -0.12, 0.12, 1);
    box(-0.1, 0.1, 1.44, 1.7, -0.1, 0.11, 2);
    box(-0.29, -0.2, 0.86, 1.4, -0.07, 0.07, 3);
    box(0.2, 0.29, 0.86, 1.4, -0.07, 0.07, 3);
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
    const n = spots.length, shirt = new Float32Array(n * 3), fan = new Float32Array(n * 4), C = new THREE.Color();
    const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0 });
    const mesh = new THREE.InstancedMesh(g, m, n);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    const fx = St.x1 - 3, OWN = ['#e8e6e0', '#3a3d42', '#16171a', '#8a8f96', '#c9b896', '#5a1a24', '#1d2433', '#7a8a6a', '#b84a3a', '#2a5a8a'];
    for (let i = 0; i < n; i++) {
      const s = spots[i];
      p.set(s.x, Y + 0.05, s.z); e.set(0, Math.atan2(fx - s.x, cz - s.z) + (R() - 0.5) * 0.35, 0); q.setFromEuler(e);
      const sc = 0.9 + R() * 0.18; one.set(sc, sc * (0.95 + R() * 0.1), sc);
      M.compose(p, q, one); mesh.setMatrixAt(i, M);
      // shirts: the band's (black and white) for some, their own for the rest
      const tee = R() < 0.4;
      C.set(tee ? '#000000' : pick(OWN));
      shirt[i * 3] = tee ? -1 - R() * 0.99 : C.r; shirt[i * 3 + 1] = C.g; shirt[i * 3 + 2] = C.b;
      // skin, trousers, a seed, and when they turn up (the front first)
      fan[i * 4] = R(); fan[i * 4 + 1] = R(); fan[i * 4 + 2] = R();
      fan[i * 4 + 3] = clamp(0.08 + s.k * 0.55 + R() * 0.32, 0, 1);
    }
    g.setAttribute('aShirt', new THREE.InstancedBufferAttribute(shirt, 3));
    g.setAttribute('aFan', new THREE.InstancedBufferAttribute(fan, 4));
    // (the ones near you are real people instead: hidden here while they are)
    this.hideA = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); this.hideA.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aHide', this.hideA);
    this.fanW = fan; this.near = new Map(); this.nearT = 0;
    const U = this.crowdU = { uFill: { value: 0 }, uBeat: { value: 0 }, uJump: { value: 0 }, uHands: { value: 0 }, uPhones: { value: 0 }, uTimeG: { value: 0 }, uCam: { value: new THREE.Vector2(1e5, 1e5) }, uWash: { value: new THREE.Color() }, uPl: { value: new THREE.Vector2(1e5, 1e5) }, uTee: { value: [new THREE.Color('#16171a'), new THREE.Color('#e8e6e0')] } };
    m.onBeforeCompile = sh => {
      Atmos.inject(sh, m);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute float aPart; attribute vec3 aShirt; attribute vec4 aFan; attribute float aHide;
uniform float uFill, uBeat, uJump, uHands, uPhones, uTimeG; uniform vec2 uPl, uCam; uniform vec3 uTee[2];
varying vec3 vFanCol; varying float vPhone;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float seed = aFan.z;
  vPhone = 0.0;
  // (and none right in front of the camera: up close they're only boxes)
  vec2 icp = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
  if (aFan.w > uFill || aHide > 0.5 || length(icp - uCam) < 4.5) transformed *= 0.0;
  // jumping on the beat (some of them), hands in the air, phones up for the slow one
  float jumper = step(0.42, fract(seed * 5.1)) * uJump;
  float ph = fract(uBeat + seed * 0.12);
  float hop = jumper * max(0.0, sin(ph * 6.2832)) * 0.24;
  float up = step(fract(seed * 9.7), uHands);
  float phone = step(fract(seed * 3.3), uPhones);
  float raise = max(up, phone);
  if (aPart > 2.5) {
    transformed.y = mix(transformed.y, 2.84 - transformed.y + 0.08 * sin(uTimeG * 2.2 + seed * 30.0) * phone, raise);
    transformed.x += raise * sin(uTimeG * 1.6 + seed * 20.0) * 0.12 * (transformed.y - 1.4) * phone;
    vPhone = phone * smoothstep(1.94, 1.975, transformed.y);
  }
  transformed.y += hop + 0.015 * sin(uTimeG * 3.0 + seed * 40.0);
  // making room for you as you go through
  vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
  vec2 dp = ip.xz - uPl; float dl = length(dp);
  if (dl < 1.05 && dl > 0.001) { vec3 wd = vec3(dp.x, 0.0, dp.y) / dl * (1.05 - dl); transformed += transpose(mat3(instanceMatrix)) * wd; }
  vec3 shirtC = aShirt.x >= 0.0 ? aShirt : (fract(-aShirt.x * 3.7) < 0.7 ? uTee[0] : uTee[1]);
  vec3 skin = mix(mix(vec3(0.78, 0.58, 0.45), vec3(0.55, 0.37, 0.26), smoothstep(0.0, 0.5, aFan.x)), vec3(0.24, 0.15, 0.1), smoothstep(0.5, 1.0, aFan.x));
  vec3 legs = aFan.y < 0.55 ? vec3(0.12, 0.16, 0.26) : aFan.y < 0.8 ? vec3(0.08) : vec3(0.42, 0.38, 0.3);
  vFanCol = aPart < 0.5 ? legs : aPart < 1.5 ? shirtC : aPart < 2.5 ? skin : mix(shirtC, skin, step(0.5, fract(seed * 13.1)));
}`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uWash; varying vec3 vFanCol; varying float vPhone;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = vFanCol;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vFanCol * uWash + vec3(1.1, 1.15, 1.3) * vPhone;');
    };
    m.customProgramCacheKey = () => 'gigcrowd-1';
    Stadium.lit(m, 0.5);
    mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = true;
    scene.add(mesh);
    this.crowd = mesh;
  },
  // ---------- the crowd round you: real people (dancing, hands up, phones up), the figures further out ----------
  nearCrowd(dt, st) {
    const P = Player, F = GIG.floor, R2 = 6.5 * 6.5, fill = this.crowdU.uFill.value;
    const inArea = st.on && fill > 0.05 && P.x > F.x0 - 8 && P.x < F.x1 + 8 && Math.abs(P.z - GIG.cz) < F.hz + 8 && !P.vehicle;
    if ((this.nearT -= dt) <= 0) {
      this.nearT = 0.3;
      const want = new Set();
      if (inArea) {
        const cand = [];
        this.crowdSpots.forEach((s, i) => { const d = d2(s.x, s.z, P.x, P.z); if (d < R2 && this.fanW[i * 4 + 3] <= fill && d > 0.8) cand.push([d, i]); });
        cand.sort((a, b) => a[0] - b[0]);
        for (const [, i] of cand.slice(0, 36)) want.add(i);
      }
      let dirty = false;
      for (const [i, p] of this.near) if (!want.has(i) || p.removed) { if (!p.removed) p.remove(); this.near.delete(i); this.hideA.array[i] = 0; dirty = true; }
      for (const i of want) {
        if (this.near.has(i) || Humans.free.length < 12) continue;
        const s = this.crowdSpots[i], h = Math.atan2(GIG.stage.x1 - 3 - s.x, GIG.cz - s.z) + (Math.random() - 0.5) * 0.4;
        const p = Peds.spawnAt(s.x, s.z, { state: 'party', tag: 'gigfan', noMind: true, h, look: fillLook(this.fanLook()) });
        if (!p) continue;
        p.partyH = h; p.dancer = false; p.keepOver = true; p.curious = false; p.timer = 1e9; p.gigSeed = Math.random();
        p.anim.danceStyle = Math.floor(Math.random() * 3); p.anim.danceT = Math.random() * 10;
        this.near.set(i, p); this.hideA.array[i] = 1; dirty = true;
      }
      if (dirty) this.hideA.needsUpdate = true;
    }
    // what they're doing: dancing in the songs, arms up in the choruses and between songs, phones up for the slow one
    const S = this.songOf(st), sec = S ? this.section(st.u) : '', U = this.crowdU.uHands.value, Ph = this.crowdU.uPhones.value;
    for (const p of this.near.values()) {
      if (p.removed) continue;
      const k = p.gigSeed;
      p.dancer = !!S && !S.ballad && sec !== 'intro' && k < 0.75 && this.energy > 0.4;
      const up = k < U || (Ph > 0.3 && k < Ph);
      p.anim.over = POSES.gigCheer; p.anim.overW = damp(p.anim.overW || 0, up ? 0.9 : 0, 4, dt);
    }
  },
  clearNear() {
    if (!this.near) return;
    for (const [i, p] of this.near) { if (!p.removed) p.remove(); this.hideA.array[i] = 0; }
    this.near.clear(); this.hideA.needsUpdate = true;
  },
  // ---------- the band ----------
  buildBand(who) {
    this.unbuildBand();
    const A = who === 'sup' ? this.support() : this.head(), n = who === 'sup' ? 3 : (A.genre === 'rock' ? 4 : 5);
    const roles = who === 'sup' ? ['sing', 'gtr', 'drums'] : n === 4 ? ['sing', 'gtr', 'bass', 'drums'] : ['sing', 'gtr', 'bass', 'drums', 'keys'];
    let seed = 3;
    for (const ch of A.name) seed = (seed * 31 + ch.charCodeAt(0)) | 0;
    this.bandWho = who;
    roles.forEach((role, i) => {
      const S = this.slots.find(s => s.role === role), B = this.backAt;
      const look = fillLook({ seed: seed + i * 17, fem: !!A.fem[i], shirt: pick(['#16171a', '#16171a', '#e8e6e0', A.col[0], '#3a3d42']), pants: pick(['#16171a', '#1d2433', '#3a3d42']), jacket: role === 'sing' || Math.random() < 0.3, jacketCol: '#16171a', hat: false, carry: null, phone: false, backpack: false, wealth: 1, shoe: 'boot' });
      const p = Peds.spawnAt(B.x, B.z + i * 0.8, { state: 'gig', tag: 'gig', noMind: true, h: Math.PI / 2, look });
      if (!p) return;
      p.gig = { role, slot: S, tx: B.x, tz: B.z + i * 0.8, on: false, pose: null, poseT: 0 };
      p.fixY = this.top; p.y = this.top; p.keepOver = true; p.curious = false; p.noSep = true;
      this.band.push(p);
    });
  },
  unbuildBand() {
    for (const p of this.band) if (!p.removed) p.remove();
    this.band = []; this.bandWho = '';
    if (this.gtrMesh) { this.gtrMesh.visible = false; this.bassMesh.visible = false; }
  },
  // the crew, the security in the pit, the people at the merch stand and the bar
  buildStaff() {
    this.staff = [];
    const G = GIG, Y = CURB;
    const crew = (x, z, h, shirt, tag) => {
      const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'gigstaff', noMind: true, h, look: fillLook({ shirt, pants: '#16171a', jacket: false, hat: false, carry: null, phone: false, backpack: false, wealth: 1 }) });
      if (p) { p.standH = h; p.curious = false; p.timer = 1e9; p.gigRole = tag; this.staff.push(p); }
      return p;
    };
    for (const z of [-9, -3, 3, 9]) crew(G.barrier - 1.2, G.cz + z, Math.PI / 2, '#f2c12e', 'sec');
    crew(G.merch.x - 1, G.merch.z - 1.3, 0, '#16171a', 'merch');
    crew(G.merch.x + 1.2, G.merch.z - 1.3, 0, '#16171a', 'merch');
    crew(G.bar.x, G.bar.z - 1.3, 0, '#7a1c26', 'bar');
    // the shirts on the merch stand's back wall: tonight's band, front and back, black and white, the tour dates
    if (this.shirts) { scene.remove(this.shirts); this.shirts = null; }
    const A = this.head();
    if (A) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
      for (let k = 0; k < 4; k++) {
        const x0 = k * 256, dark = k % 2 === 0, body = dark ? '#3a3d44' : '#f2efe6', ink = dark ? A.col[0] : '#16171a';
        // (a T-shirt's outline: body, sleeves, the neck)
        g.fillStyle = body; g.beginPath(); g.moveTo(x0 + 70, 30); g.lineTo(x0 + 105, 18); g.quadraticCurveTo(x0 + 128, 40, x0 + 151, 18); g.lineTo(x0 + 186, 30); g.lineTo(x0 + 236, 72); g.lineTo(x0 + 206, 104); g.lineTo(x0 + 186, 90); g.lineTo(x0 + 186, 240); g.lineTo(x0 + 70, 240); g.lineTo(x0 + 70, 90); g.lineTo(x0 + 50, 104); g.lineTo(x0 + 20, 72); g.closePath(); g.fill();
        g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
        if (k < 2) { g.font = '900 30px "Big Shoulders Display", Impact, sans-serif'; const words = A.name.toUpperCase().split(' '); words.forEach((w, i) => g.fillText(w, x0 + 128, 100 + i * 30 - (words.length - 1) * 15, 110)); g.beginPath(); g.arc(x0 + 128, 170, 22, 0, TAU); g.strokeStyle = ink; g.lineWidth = 4; g.stroke(); }
        else { g.font = '700 12px "Barlow Semi Condensed", Arial, sans-serif'; ['WORLD TOUR', 'COBALT BAY', 'EASTGATE STADIUM', '· · ·', 'ON THE ROAD'].forEach((t, i) => g.fillText(t, x0 + 128, 80 + i * 22)); }
      }
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const grp = this.shirts = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.5, color: 0xb8b8b8 });
      for (let k = 0; k < 5; k++) { const pg = new THREE.PlaneGeometry(0.85, 0.85), uv = pg.attributes.uv, i = k % 4; for (let n = 0; n < uv.count; n++) uv.setX(n, (i + uv.getX(n)) / 4); const m = new THREE.Mesh(pg, mat); m.position.set(G.merch.x - 2.0 + k * 1.0, Y + 1.9, G.merch.z - 2.27); m.rotation.y = 0; grp.add(m); }
      scene.add(grp);
    }
    void Y;
  },
  unbuildStaff() { for (const p of this.staff || []) if (!p.removed) p.remove(); this.staff = []; if (this.shirts) { scene.remove(this.shirts); this.shirts = null; } },
  setShown(on) {
    this.mesh.visible = on; this.glowMesh.visible = on; this.kickMesh.visible = on; this.floorMesh.visible = on; this.crowd.visible = on; this.wall.visible = on;
    for (const s of this.screens) s.visible = on;
    for (const s of this.signs) s.visible = on;
    for (const b of this.boxes) b.h = on ? b.gig : -50;
    if (!on) { for (const f of this.fix) { f.beam.visible = false; f.head.visible = false; } this.washOn = false; this.wash.intensity = 0; }
    else for (const f of this.fix) f.head.visible = true;
  },
  build() {
    this.built = true;
    this.setShown(true);
    this.buildStaff();
    const A = this.head(), T = this.crowdU.uTee.value;
    T[0].set(A.tee); T[1].set(A.tee === '#f2efe6' ? '#16171a' : '#e8e6e0');
    this.drawLogo(A);
  },
  unbuild() {
    this.built = false;
    this.setShown(false);
    this.unbuildBand(); this.unbuildStaff(); this.clearNear();
    this.watching = false;
    GigCam.on = false;
    if (this.tape) { this.tape = false; Audio.partyLevel = 0; Audio.partyOn = false; }
  },
  // ---------- every frame ----------
  update(dt) {
    if (!this.mesh) return;
    const st = this.at(), G = GIG, d = Math.hypot(Player.x - G.cx, Player.z - G.cz);
    const want = this.isDay() && Time.hour >= G.doors - 0.75 && Time.hour < G.leave && d < 420;
    if (want && !this.built) this.build();
    else if (!want && this.built) this.unbuild();
    // (the clock: slower while you're in the bowl for the music)
    Time.slow = this.built && this.live(st) && this.inBowl() ? G.slow : 1;
    // the word on the street at the doors
    if (st.on && this.toastDay !== (Save.d.day || 0)) { this.toastDay = Save.d.day || 0; HUD.toast(`Tonight at Eastgate Stadium: ${titleCase(this.head().name)} live, with ${titleCase(this.support().name)}. Doors at 7, tickets $${G.ticket} at the gates`); }
    this.flood = this.built ? this.floodFor(st) : 1;
    if (!this.built) { this.excite = 0; return; }
    const U = this.crowdU;
    U.uTimeG.value += dt;
    U.uFill.value = this.floorFill(st);
    U.uPl.value.set(Player.x, Player.z); U.uCam.value.set(camera.position.x, camera.position.z);
    // the band: on for their set, off between
    const who = st.on && st.m >= 55 && st.m < 93 ? 'sup' : st.on && st.m >= 110 && st.m < 245 ? 'head' : '';
    if (who !== this.bandWho) { if (who) this.buildBand(who); else this.unbuildBand(); }
    // the evening's moments: songs starting and ending, the talk between them
    const seg = st.seg || null;
    if (seg !== this.lastSeg) { this.onSeg(st, this.lastSeg); this.lastSeg = seg; }
    this.show(dt, st);
    this.music(dt, st, d);
    this.updateFans(dt, st, d);
    this.gate(st);
    this.updateInstruments();
    this.nearCrowd(dt, st);
    // the camera on the side screens, while the band's on
    GigCam.on = !!(this.band.length && this.live(st) && d < 160);
    if (GigCam.on) GigCam.tick(dt);
    this.screenU.uOn.value = damp(this.screenU.uOn.value, this.live(st) ? 1 : st.on ? 0.35 : 0, 2, dt);
    this.screenU.uLive.value = GigCam.on ? 1 : 0;
    // watching: until you move off
    if (this.watching) {
      const S = Input.state;
      if (!this.live(st) || Player.state !== 'foot' || Player.vehicle || Math.abs(S.moveX) + Math.abs(S.moveY) > 0.1 || !this.inBowl()) this.stopWatch();
      else this.watchPose(dt, st);
    }
    // a souvenir from the stage at the end, if you're right at the front
    if (st.kind === 'finale' && st.u > 0.15 && this.souvenirDay !== (Save.d.day || 0) && this.hasTicket()) this.souvenir();
    if (st.kind === 'finale' && this.seenDay !== (Save.d.day || 0) && this.hasTicket() && this.inBowl()) this.seen();
  },
  // the floodlights: up while people come in and go, down for the music
  floodFor(st) {
    if (!st.on) return 1;
    if (st.kind === 'doors' || st.kind === 'change') return 0.55;
    if (st.kind === 'after') return 0.75;
    if (st.kind === 'intro') return lerp(0.5, 0.02, clamp(st.u * 3, 0, 1));
    if (st.kind === 'finale') return st.u > 0.55 ? lerp(0.05, 0.75, clamp((st.u - 0.55) * 4, 0, 1)) : 0.04;
    if (st.who === 'sup') return 0.22;
    return 0.04;
  },
  floorFill(st) {
    if (!st.on) return 0;
    if (st.m < 60) return 0.1 + 0.45 * st.m / 60;
    if (st.m < 118) return 0.55 + 0.47 * (st.m - 60) / 58;
    if (st.kind !== 'after') return 1.02;
    return 1.02 * (1 - st.u * 1.15);
  },
  standFill() {
    if (!this.built) return 0;
    const st = this.at();
    if (!st.on) return 0;
    return clamp(this.floorFill(st), 0, 1) * 0.82;
  },
  // the crowd in the stands: the band's colours, cheering with the floor (called from Match.update)
  standMood(U) {
    if ((this.coloursDay !== (Save.d.day || 0))) { this.coloursDay = Save.d.day || 0; const A = this.head(); U.uHome.value[0].set(A.tee); U.uHome.value[1].set('#e8e6e0'); U.uAway.value[0].set(A.tee); U.uAway.value[1].set('#e8e6e0'); }
    U.uCheer.value = Math.max(this.excite * 0.9, this.crowdU.uHands.value * 0.6);
    U.uCheerAway.value = 0;
    if (typeof Audio !== 'undefined') Audio.crowdExcite = this.excite;
  },
  // a new part of the evening
  onSeg(st, was) {
    const inside = this.inBowl(), A = this.actOf(st), D = Save.d.day || 0;
    const say = (k) => { if (inside) { const L = GIG_SAY[k]; HUD.say(titleCase(A.name), pick(L).replace('{n}', titleCase(A.name)), 3.6); } };
    if (st.kind === 'song') {
      const S = this.songOf(st);
      if (inside) HUD.toast(`♪ "${S.title}" · ${titleCase(A.name)}`);
      this.pyroT = 0; this.lastSec = '';
    }
    if (was && was.kind === 'song') { this.roar = 1; if (Audio.cr) Audio.cr.boost = 1; }
    if (st.kind === 'gap') {
      if (st.who === 'sup') say(st.k === 0 ? 'support' : 'mid');
      else if (st.k === 0) say('hello');
      else if (st.k === 4) say('ballad');
      else if (st.k === 7) say('encore');
      else say('mid');
    }
    if (st.kind === 'bye') say('bye');
    if (st.kind === 'off') { say('bye'); this.roar = 1; }
    if (st.kind === 'finale') { say('last'); this.fireworksT = 0; this.confetti(2.5); }
    if (st.kind === 'intro' && inside) HUD.toast(`The lights go down. ${titleCase(this.head().name)}!`);
    if (st.kind === 'walkon' && inside) HUD.toast(`${titleCase(this.support().name)}, the support act, walk on`);
    void D;
  },
  // ---------- the show: lights, screens, flames, the crowd's mood ----------
  show(dt, st) {
    const S = this.songOf(st), A = this.actOf(st), now = Game.time;
    const sec = S ? this.section(st.u) : '';
    // the beat: from the music's own clock when it's playing, else counted here
    const bpm = S ? S.bpm : 120;
    this.beatClock = (this.beatClock || 0) + dt * bpm / 60;
    let beat = this.beatClock;
    if (this.au && this.au.beatAt && S) { const bl = 60 / bpm, c = Audio.ctx.currentTime, b = this.au.beatAt; if (c >= b) beat = this.au.beatN + (c - b) / bl; }
    this.beat = beat;
    const inten = !S ? 0 : S.ballad ? ({ intro: 0.25, verse: 0.3, pre: 0.4, chorus: 0.55, bridge: 0.35, end: 0.2 }[sec]) : ({ intro: 0.45, verse: 0.6, pre: 0.75, chorus: 1, bridge: 0.65, end: 0.5 }[sec]);
    this.energy = damp(this.energy, S ? inten : st.kind === 'finale' ? 0.9 : st.kind === 'intro' ? clamp(st.u * 2 - 0.6, 0, 1) * 0.8 : 0.08, 4, dt);
    this.roar = Math.max(0, (this.roar || 0) - dt * 0.6);
    this.excite = Math.max(this.energy * (S && S.ballad ? 0.3 : 0.75), this.roar);
    // the crowd on the floor
    const U = this.crowdU;
    U.uBeat.value = beat % 1;
    U.uJump.value = damp(U.uJump.value, S && !S.ballad && (sec === 'chorus' || (A.genre === 'electro' && sec !== 'bridge')) ? 1 : S && !S.ballad ? 0.3 : 0, 3, dt);
    const hands = st.kind === 'gap' || st.kind === 'bye' || st.kind === 'finale' || (st.kind === 'intro' && st.u > 0.5) ? 0.75 : S && !S.ballad ? (sec === 'chorus' ? 0.62 : sec === 'pre' ? 0.35 : 0.14) : 0.05;
    U.uHands.value = damp(U.uHands.value, hands, 3, dt);
    U.uPhones.value = damp(U.uPhones.value, (S && S.ballad) || st.kind === 'off' ? 0.72 : 0, 1.5, dt);
    // the colours: the act's two, white flashes on the beat in the choruses
    const c1 = _gigC1.set(A.col[0]), c2 = _gigC2.set(A.col[1]), pulse = Math.exp(-((beat % 1)) * 5);
    const lit = this.live(st) && st.kind !== 'off';
    U.uWash.value.copy(c1).lerp(c2, 0.5 + 0.5 * Math.sin(now * 0.4)).multiplyScalar(lit ? 0.08 + 0.12 * this.energy * pulse : 0.0);
    // the wash on the band: the spotlight
    const W = this.wash, St = GIG.stage;
    this.washOn = !!(lit && this.band.length && !Player.vehicle);
    if (this.washOn) {
      W.position.set(St.x1 + 6, this.Y + St.roof - 0.5, GIG.cz); W.target.position.set(St.x0 + 8, this.top + 1.2, GIG.cz); W.target.updateMatrixWorld();
      W.angle = 0.62; W.penumbra = 0.75; W.distance = 60; W.decay = 1.0;
      W.color.copy(c1).lerp(_gigC3.setRGB(1, 1, 1), sec === 'chorus' ? 0.5 + 0.4 * pulse : 0.65);
      W.intensity = damp(W.intensity, 115 * (0.6 + 0.4 * this.energy), 6, dt);
    }
    // the moving heads
    const on = lit && (S || st.kind === 'finale' || (st.kind === 'intro' && st.u > 0.6));
    const pat = S ? (S.mode + (sec === 'chorus' ? 1 : 0)) % 4 : 2;
    for (const f of this.fix) {
      const m = f.beam.material, i = f.i;
      let I = 0;
      if (on) {
        // (the band's own lights: the deck's floor row only for the ballad, everything for the choruses)
        if (f.row === 2) I = S && S.ballad ? 0.6 : sec === 'chorus' ? 0.8 + 0.6 * pulse : 0.35;
        else if (f.row === 1) I = sec === 'chorus' || sec === 'bridge' || st.kind === 'finale' ? 0.9 * (0.6 + 0.4 * pulse) : S && S.ballad ? 0 : 0.4;
        else I = sec === 'verse' || sec === 'intro' ? (i % 2 ? 0.7 : 0) : S && S.ballad ? (i % 3 === 0 ? 0.6 : 0) : 0.85 * (0.55 + 0.45 * (pat === 3 ? ((Math.floor(beat) + i) % 2) : pulse));
        if (A.genre === 'electro' && sec === 'chorus' && f.row === 0) I *= ((Math.floor(beat * 2) + i) % 2) ? 1.4 : 0.2;
      }
      I *= st.who === 'sup' ? 0.6 : 1;
      m.uniforms.uI.value = damp(m.uniforms.uI.value, I, 14, dt);
      f.beam.visible = m.uniforms.uI.value > 0.02;
      m.uniforms.uCol.value.copy(f.row === 1 ? (i % 2 ? c1 : c2) : (i % 2 ? c2 : c1));
      if (sec === 'chorus' && f.row === 0 && i % 3 === 0) m.uniforms.uCol.value.setRGB(1, 0.98, 0.95);
      f.head.material.color.copy(m.uniforms.uCol.value).multiplyScalar(0.1 + m.uniforms.uI.value * 2.5);
      if (!f.beam.visible) continue;
      // where it points: sweeps over the crowd, fans out, circles, down onto the band
      const t = now, k = (i - (f.row === 0 ? 6.5 : f.row === 1 ? 3.5 : 2.5));
      let tx, ty, tz;
      if (f.row === 2) { tx = f.x + 6 + 3 * Math.sin(t * 0.7 + i); ty = f.y + 30; tz = f.z + k * 4 + 6 * Math.sin(t * 0.9 + i * 0.7); }
      else if (f.row === 1) { tx = f.x + 18 + 10 * Math.sin(t * 0.5); ty = f.y + 14 + 8 * Math.cos(t * 0.6 + i); tz = f.z + k * 9; }
      else if (pat === 0) { tx = f.x + 22; ty = this.Y + 0.5; tz = GIG.cz + 22 * Math.sin(t * 0.8 + i * 0.25); }
      else if (pat === 1) { tx = f.x + 18; ty = this.Y + 4 + 6 * Math.sin(t * 1.3); tz = f.z + k * 3.5; }
      else if (pat === 2) { tx = f.x + 14 + 6 * Math.cos(t * 1.1 + i * 0.6); ty = this.Y; tz = f.z + 6 * Math.sin(t * 1.1 + i * 0.6); }
      else { tx = f.x + 26; ty = this.Y + 12 + 6 * Math.sin(t * 0.5 + i * 0.45); tz = f.z + k * 2.6 + 5 * Math.sin(t * 0.7); }
      _gigV.set(tx, ty, tz);
      f.beam.lookAt(_gigV); f.head.lookAt(_gigV);
    }
    // the wall behind the band
    const WU = this.wallU;
    WU.uT.value += dt; WU.uBeat.value = beat; WU.uE.value = this.energy;
    WU.uOn.value = damp(WU.uOn.value, !st.on ? 0 : st.kind === 'off' ? 0.05 : lit ? 1 : 0.55, 3, dt);
    WU.uMode.value = !S ? 2 : S.ballad ? 3 : sec === 'chorus' ? S.mode % 2 : sec === 'intro' || sec === 'end' ? 2 : (S.mode + 1) % 2;
    WU.uC1.value.copy(c1); WU.uC2.value.copy(c2);
    this.drawLogo(A);
    // flames along the front of the deck on the big choruses
    if (S && S.pyro && sec === 'chorus' && st.u > 0.62 && !this.pyroDone) { this.pyroDone = true; this.pyroT = 1.4; }
    if (S && sec !== 'chorus') this.pyroDone = false;
    if ((this.pyroT || 0) > 0) {
      this.pyroT -= dt;
      for (const z of [-12, -6, 6, 12]) for (let n = 0; n < 3; n++) FX.glowSys.emit(St.x1 - 0.4, this.top + 0.3, GIG.cz + z + rand(-0.2, 0.2), rand(-0.4, 0.4), rand(7, 11), rand(-0.4, 0.4), rand(0.5, 0.9), 1.6, 0.6, 1.0, 0.62, 0.2, 1, 0.6, -0.5, 1.0, 0.25, 0.04);
      if (this.pyroT > 1.3 && this.inBowl()) { FX.shake = Math.max(FX.shake || 0, 0.15); Audio.noise && Audio.noise(Audio.ctx ? Audio.ctx.currentTime : 0, 0.9, 0.12, 'lowpass', 600, 0.7, 120); }
    }
    // confetti over the floor for the last song's choruses, and at the end
    if (S && st.k === 9 && sec === 'chorus' && !this.confDone) { this.confDone = true; this.confetti(3); }
    if (!S || st.k !== 9) this.confDone = false;
    if ((this.confT || 0) > 0) {
      this.confT -= dt;
      const COLS = [[1, 0.2, 0.4], [1, 0.85, 0.2], [0.2, 0.8, 1], [0.95, 0.95, 0.95], [0.6, 0.3, 1]];
      for (let n = 0; n < 14; n++) {
        const c = COLS[Math.floor(Math.random() * COLS.length)];
        FX.smokeSys.emit(St.x1 + rand(-1, 3), this.Y + St.roof - 1, GIG.cz + rand(-14, 14), rand(2, 9), rand(2, 6), rand(-2.5, 2.5), rand(5, 8), 0.16, 0.13, c[0], c[1], c[2], 1, 1.4, 1.2);
      }
    }
    // fireworks from the roof of the stands, at the end
    if (st.kind === 'finale' && st.u > 0.3) {
      this.fireworksT = (this.fireworksT || 0) - dt;
      if (this.fireworksT <= 0) { this.fireworksT = rand(0.25, 0.6); this.firework(); }
    }
  },
  confetti(sec) { this.confT = sec; },
  firework() {
    const S = STADIUM, a = rand(0, TAU), r = rand(10, 45);
    const x = S.cx + Math.cos(a) * r, z = S.cz + Math.sin(a) * r * 0.7, y = this.Y + rand(45, 70);
    const COLS = [[1, 0.3, 0.3], [1, 0.8, 0.3], [0.3, 0.7, 1], [0.6, 1, 0.5], [1, 0.5, 0.9], [1, 1, 1]];
    const c = COLS[Math.floor(Math.random() * COLS.length)], n = 70;
    for (let i = 0; i < n; i++) {
      const u = rand(-1, 1), t = rand(0, TAU), s = Math.sqrt(1 - u * u), v = rand(11, 14);
      FX.glowSys.emit(x, y, z, Math.cos(t) * s * v, u * v + 2, Math.sin(t) * s * v, rand(1.2, 1.8), 0.7, 0.25, c[0], c[1], c[2], 1, 1.4, 3.5, c[0] * 0.8, c[1] * 0.5, c[2] * 0.4);
    }
    const t0 = Audio.ctx && Audio.ready ? Audio.ctx.currentTime : 0, dd = Math.hypot(x - camera.position.x, z - camera.position.z);
    if (t0 && dd < 500) { const v = clamp(1 - dd / 500, 0, 1); Audio.noise(t0 + dd / 340, 0.6, 0.18 * v, 'lowpass', 900, 0.8, 90); Audio.noise(t0 + dd / 340 + 0.05, 1.4, 0.05 * v, 'highpass', 3000, 0.7); }
  },
  // the guitar and the bass, on whoever's carrying them
  updateInstruments() {
    const set = (mesh, p) => {
      if (!p || p.removed) { mesh.visible = false; return; }
      mesh.visible = true;
      const h = p.h, fx = Math.sin(h), fz = Math.cos(h);
      mesh.position.set(p.x + fx * 0.2, p.y + 1.02, p.z + fz * 0.2);
      mesh.rotation.set(0, h, 0); mesh.rotateZ(0.45); mesh.rotateX(-0.12);
    };
    set(this.gtrMesh, this.band.find(p => p.gig.role === 'gtr'));
    set(this.bassMesh, this.band.find(p => p.gig.role === 'bass'));
  },
  // ---------- the band, moving ----------
  pedAi(p, dt) {
    const v = p.gig;
    if (!v) { p.state = 'idle'; return; }
    const st = this.at(), S = this.songOf(st), sec = S ? this.section(st.u) : '';
    // on stage for their part of the evening; back to the wings between
    let on = false;
    if (this.bandWho === 'sup') on = st.m >= 59.2 && st.m < 92;
    else on = (st.m >= 119 && st.kind !== 'off' && st.kind !== 'after') || (st.kind === 'off' && st.u > 0.82) || (st.kind === 'finale' && st.u < 0.85);
    const T = on ? v.slot : this.backAt;
    v.tx = T.x; v.tz = on ? T.z : T.z + GIG_SLOTS.findIndex(s => s.role === v.role) * 0.8;
    const dx = v.tx - p.x, dz = v.tz - p.z, dd = Math.hypot(dx, dz), sp = 1.5 * dt;
    if (dd > 0.05) { const s = Math.min(dd, sp) / dd; p.x += dx * s; p.z += dz * s; }
    const there = dd < 0.3;
    p.wantH = there ? Math.PI / 2 + (v.role === 'gtr' ? 0.25 : v.role === 'bass' ? -0.25 : 0) : Math.atan2(dx, dz);
    // up on the drum riser
    p.fixY = there && v.role === 'drums' && on ? v.slot.y : this.top;
    const a = p.anim, b = this.beat || 0, ph = b % 1;
    if (!there) { a.overW = 0; return; }
    // playing: each to their instrument, in time
    let pose = null, w = 0;
    if (st.kind === 'finale' && on) { pose = st.u < 0.5 ? POSES.gigWave : POSES.gigBow; w = 1; }
    else if (S && on) {
      const r = v.role, hit = ph < 0.5;
      if (r === 'sing') { pose = sec === 'chorus' && Math.floor(b / 4) % 3 === 0 ? POSES.gigBelt : POSES.gigSing; w = sec === 'intro' || sec === 'bridge' || sec === 'end' ? 0.25 : 1; }
      else if (r === 'gtr' || r === 'bass') { pose = hit ? POSES.gigGtr : POSES.gigGtr2; w = 1; }
      else if (r === 'drums') { pose = hit ? POSES.gigDrum : POSES.gigDrum2; w = 1; }
      else if (r === 'keys') { pose = POSES.gigKeys; w = 1; }
    } else if (on) {
      if (v.role === 'drums') { pose = POSES.gigDrum; w = 1; }
      else if (v.role === 'gtr' || v.role === 'bass') { pose = POSES.gigGtr; w = 0.8; }
      else if (v.role === 'sing' && (st.kind === 'gap' || st.kind === 'bye')) { pose = st.u < 0.4 ? POSES.gigWave : POSES.gigSing; w = 0.9; }
    }
    a.over = pose; a.overW = pose ? w : 0;
    // (the singer moves about the front of the stage in the choruses)
    if (v.role === 'sing' && S && on && sec === 'chorus') { v.slot = Object.assign({}, this.slots[0], { z: this.slots[0].z + Math.sin(Game.time * 0.35) * 4 }); }
    else if (v.role === 'sing') v.slot = this.slots[0];
  },
  // ---------- your ticket, the gates, the merch, the bar ----------
  gate(st) {
    const S = STADIUM, x = Player.x, z = Player.z;
    if (!st.on || st.kind === 'after' || Player.vehicle) return;
    const ins = Math.abs(x - S.cx) < S.in.hx + S.depth - 5 && Math.abs(z - S.cz) < S.in.hz + S.depth - 5;
    if (!ins || !inStadiumTunnel(x, z, S.tunnel / 2 + 0.5)) return;
    const west = x < S.cx - S.in.hx + 2;
    if (this.hasTicket() && !west) return;
    const T = stadiumTunnels().sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    Player.place(T.x + T.nx * (S.depth + 2.5), T.z + T.nz * (S.depth + 2.5), Math.atan2(-T.nx, -T.nz) + Math.PI);
    if (Game.time - this.said > 4) { this.said = Game.time; HUD.toast(west ? 'That way\'s backstage: crew only' : `Tickets only tonight: $${GIG.ticket} from the stewards at the gate`); }
  },
  atGate() {
    const S = STADIUM;
    for (const T of stadiumTunnels()) {
      if (T.nx < -0.5) continue;
      const gx = T.x + T.nx * (S.depth + 2), gz = T.z + T.nz * (S.depth + 2);
      if (Math.hypot(Player.x - gx, Player.z - gz) < 4.5) return T;
    }
    return null;
  },
  atStand(P) { return !Player.vehicle && Player.state === 'foot' && Math.hypot(Player.x - P.x, Player.z - (P.z + 1.2)) < 2.4; },
  prompt(key) {
    const st = this.at();
    if (!this.built || !st.on || Player.vehicle || Player.state !== 'foot') return null;
    const A = this.head();
    if (this.atStand(GIG.merch)) return `${key('E')} Buy the ${titleCase(A.name)} tour T-shirt ($${GIG.tee})`;
    if (this.atStand(GIG.bar)) return `${key('E')} A beer ($${GIG.drink})`;
    if (st.kind === 'after') return null;
    if (this.atGate()) return this.hasTicket() ? null : `${key('E')} Buy a ticket: ${titleCase(A.name)} tonight ($${GIG.ticket})`;
    if (this.live(st) && this.onFloor() && this.band.length) return this.watching ? `${key('E')} Stop watching` : `${key('E')} Watch the show`;
    return null;
  },
  interact() {
    const st = this.at();
    if (!this.built || !st.on || Player.vehicle || Player.state !== 'foot') return false;
    const A = this.head();
    if (this.atStand(GIG.merch)) {
      if (!Money.pay(GIG.tee)) { HUD.toast('Not enough money for the shirt'); return true; }
      const H = Save.d.home;
      H.mine = Object.assign({}, Outfitter.baseLook(), CLOTH_ITEMS.print.look(A.tee));
      Homes.wear('mine', true);
      Laundry.clean && Laundry.clean('mine');
      const R = this.rec(); R.tees = (R.tees || 0) + 1;
      Save.write();
      Audio.cash && Audio.cash();
      HUD.toast(`The ${titleCase(A.name)} tour T-shirt: you put it on`);
      return true;
    }
    if (this.atStand(GIG.bar)) {
      if (!Money.pay(GIG.drink)) { HUD.toast('Not enough money for a drink'); return true; }
      Player.tipsy = Math.min(1, (Player.tipsy || 0) + 0.3);
      Audio.cash && Audio.cash();
      HUD.toast(Player.tipsy > 0.9 ? 'Maybe that one was a mistake.' : 'A cold beer in a plastic cup. $9, of course.');
      return true;
    }
    if (st.kind === 'after') return false;
    if (this.atGate() && !this.hasTicket()) {
      if (!Money.pay(GIG.ticket)) { HUD.toast('Not enough money for a ticket'); return true; }
      this.ticketDay = Save.d.day || 0;
      Audio.cash && Audio.cash();
      HUD.toast(`Ticket: ${titleCase(A.name)} with ${titleCase(this.support().name)}, tonight. Floor, general admission`);
      return true;
    }
    if (this.live(st) && this.onFloor() && this.band.length) { if (this.watching) this.stopWatch(); else this.startWatch(); return true; }
    return false;
  },
  rec() { return (Save.d.gigs = Save.d.gigs || { seen: [], picks: 0, setlists: 0, tees: 0, n: 0 }); },
  // right at the barrier, in the middle, at the end: a pick from the guitarist or the setlist off the stage
  souvenir() {
    const G = GIG;
    if (!(Player.x < G.barrier + 2.8 && Math.abs(Player.z - G.cz) < 7)) return;
    this.souvenirDay = Save.d.day || 0;
    const R = this.rec(), A = this.head();
    if (Math.random() < 0.5) { R.picks++; HUD.toast(`The guitarist flicks a pick into the front row, and you catch it. A ${titleCase(A.name)} pick, yours to keep`); }
    else { R.setlists++; HUD.toast(`Someone from the crew hands the setlist over the barrier, and it's you who gets it. ${titleCase(A.name)}, tonight's songs`); }
    Save.write();
  },
  seen() {
    this.seenDay = Save.d.day || 0;
    const R = this.rec(), A = this.head();
    R.n++;
    if (!R.seen.includes(A.name)) R.seen.push(A.name);
    Save.write();
    HUD.big && HUD.big(titleCase(A.name), 'Live at Eastgate Stadium', 'ok');
  },
  // ---------- watching it like the concert film ----------
  startWatch() { this.watching = true; this.shot = 0; this.shotT = 0; Player.dancing = true; this.camInit = false; HUD.hint && HUD.hint('gigwatch', 'Move to stop watching'); },
  stopWatch() { this.watching = false; Player.dancing = false; if (Player.anim) Player.anim.overW = 0; CameraRig.lookT = 9; CameraRig.yaw = Math.atan2(GIG.stage.x1 - 4 - Player.x, GIG.cz - Player.z) + Math.PI; },
  watchPose(dt, st) {
    const S = this.songOf(st), sec = S ? this.section(st.u) : '';
    Player.dancing = !!S && !S.ballad && sec !== 'intro';
    // hands up in the choruses, and between the songs
    const up = (S && sec === 'chorus' && !S.ballad) || st.kind === 'gap' || st.kind === 'finale';
    const a = Player.anim;
    this.upW = damp(this.upW || 0, up ? 1 : 0, 4, dt);
    a.over = POSES.gigCheer; a.overW = this.upW * 0.9;
    // face the stage
    Player.h = dampAngle(Player.h, Math.atan2(GIG.stage.x1 - Player.x, GIG.cz - Player.z), 4, dt);
  },
  // the shots: (eye, target) for each
  shotOf(i) {
    const St = GIG.stage, cz = GIG.cz, top = this.top, find = r => this.band.find(p => p.gig.role === r && !p.removed);
    const P = Player, t = Game.time;
    switch (i % 7) {
      case 0: { const s = find('sing'); if (!s) break; return [s.x + 3.2, s.y + 1.75, s.z + 1.2 * Math.sin(t * 0.2), s.x, s.y + 1.55, s.z]; }
      case 1: { const s = find('gtr'); if (!s) break; return [s.x + 2.4, s.y + 1.3, s.z + 1.8, s.x, s.y + 1.2, s.z]; }
      case 2: { const s = find('drums'); if (!s) break; return [s.x - 1.6, s.y + 2.6, s.z - 1.2, s.x + 1.5, s.y + 0.8, s.z + 0.4]; }
      case 3: return [St.x0 + 9, top + 2.2, cz - 11, GIG.floor.x0 + 15, CURB + 1.2, cz + 4];                 // the crowd from the stage
      case 4: return [P.x + 1.5, P.y + 2.4, P.z + (P.z > cz ? 2 : -2), St.x1 - 2, top + 2, cz];             // over your shoulder
      case 5: return [GIG.foh.x + 2, CURB + 9 + Math.sin(t * 0.3), cz + 6 * Math.sin(t * 0.15), St.x1 - 6, top + 4, cz]; // the wide from the desk
      default: { const s = find('bass') || find('keys') || find('sing'); if (!s) break; return [s.x + 2.8, s.y + 1.5, s.z - 1.6, s.x, s.y + 1.3, s.z]; }
    }
    return [GIG.foh.x + 2, CURB + 9, cz, St.x1 - 6, top + 4, cz];
  },
  camera(dt) {
    if (!this.watching) return false;
    this.shotT -= Game.rawDt || dt;
    if (this.shotT <= 0) { this.shot = (this.shot + 1 + Math.floor(Math.random() * 3)) % 7; this.shotT = rand(3.5, 6); this.camInit = false; }
    const s = this.shotOf(this.shot), c = camera.position;
    if (!this.camInit) { c.set(s[0], s[1], s[2]); this.camInit = true; }
    else { const k = 1 - Math.exp(-3 * dt); c.x += (s[0] - c.x) * k; c.y += (s[1] - c.y) * k; c.z += (s[2] - c.z) * k; }
    camera.lookAt(s[3], s[4], s[5]);
    CameraRig.tx = Player.x; CameraRig.ty = Player.y + 1.4; CameraRig.tz = Player.z;
    const fov = this.shot % 7 === 5 || this.shot % 7 === 3 ? 50 : 40;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); FX.resize && FX.resize(); }
    Input.mdx = 0; Input.mdy = 0;
    return true;
  },
  // ---------- the fans on their way in and out ----------
  fanLook() {
    const A = this.head(), tee = Math.random() < 0.45;
    return { shirt: tee ? A.tee : undefined, jacket: Math.random() < 0.2, hat: Math.random() < 0.1 ? 'cap' : false, carry: Math.random() < 0.12 ? 'cup' : null, phone: Math.random() < 0.3, backpack: false, wealth: 1 };
  },
  updateFans(dt, st, d) {
    for (let i = this.fans.length - 1; i >= 0; i--) if (this.fans[i].removed || this.fans[i].dead) this.fans.splice(i, 1);
    if (!st.on || d > 240 || (this.fanT -= dt) > 0) return;
    this.fanT = 0.5;
    const S = STADIUM, inbound = st.m < 125, outbound = st.kind === 'after' || (st.kind === 'finale' && st.u > 0.8);
    if ((!inbound && !outbound) || this.fans.length > 26 || Humans.free.length < 14) return;
    const T = pick(stadiumTunnels().filter(t => t.nx > -0.5)), mouth = { x: T.x + T.nx * (S.depth + 1.5), z: T.z + T.nz * (S.depth + 1.5) };
    const a = Math.atan2(T.nz, T.nx) + rand(-0.9, 0.9), r = rand(70, 110);
    const n = nearestNode(mouth.x + Math.cos(a) * r, mouth.z + Math.sin(a) * r);
    if (!n) return;
    const street = { x: n[0] * P + pick([-1, 1]) * (HR + 2 + rand(-1, 1)), z: n[1] * P + pick([-1, 1]) * (HR + 2 + rand(-1, 1)) };
    if (!pointFree(street.x, street.z, 0.35)) return;
    if (Math.hypot(street.x - Player.x, street.z - Player.z) < 25 && inbound) return;
    let p;
    if (inbound) {
      p = Peds.spawnAt(street.x, street.z, { look: fillLook(this.fanLook()), state: 'goto', tag: 'fan' });
      if (p) p.target = { x: mouth.x, z: mouth.z, next: { x: T.x + T.nx * 4, z: T.z + T.nz * 4, then: 'remove' } };
    } else {
      p = Peds.spawnAt(mouth.x - T.nx * 2, mouth.z - T.nz * 2, { look: fillLook(this.fanLook()), state: 'goto', tag: 'fan' });
      if (p) p.target = { x: street.x, z: street.z, then: 'remove' };
    }
    if (p) { p.speed = rand(1.25, 1.55); p.timer = 1e9; p.fan = true; this.fans.push(p); }
  },
  // ---------- the board over the north stand (from Match.drawBoard) ----------
  drawBoard(B, force) {
    if (!this.isDay()) return false;
    const st = this.at(), A = this.head(), Sp = this.support();
    const line = !st.on ? (Time.hour < GIG.doors ? 'TONIGHT  DOORS 19:00' : 'THANK YOU, GOODNIGHT') : st.kind === 'doors' ? `${Sp.name} 20:00` : st.kind === 'change' ? `${A.name} 21:00` : st.kind === 'after' ? 'THANK YOU, GOODNIGHT' : 'LIVE';
    const key = 'gig|' + A.name + '|' + line;
    if (key === Match.boardKey && !force) return true;
    Match.boardKey = key;
    const g = B.ctx;
    g.fillStyle = '#05070c'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = A.col[0]; g.fillRect(0, 0, 512, 56);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#ffffff'; g.font = '800 38px "Big Shoulders Display", Impact, sans-serif'; g.fillText('EASTGATE STADIUM  ·  LIVE', 256, 30, 488);
    g.font = '800 64px "Big Shoulders Display", Impact, sans-serif'; g.fillStyle = '#ffd23a'; g.fillText(A.name, 256, 128, 488);
    g.font = '700 30px "Courier New", monospace'; g.fillStyle = '#e8ecf2'; g.fillText(line, 256, 214, 488);
    B.tex.needsUpdate = true;
    return true;
  },
  // on the map
  blips() {
    const S = STADIUM, st = this.at(), A = this.head();
    const desc = st.on ? (st.kind === 'after' ? 'The concert\'s over' : `Live tonight: ${titleCase(A.name)}, with ${titleCase(this.support().name)} · doors 7, show at 9 · tickets $${GIG.ticket}`) : Time.hour < GIG.doors ? `Tonight: ${titleCase(A.name)} live · doors at 7` : 'The concert\'s over';
    return [{ x: S.cx, z: S.cz + S.in.hz + S.depth + 2, glyph: '♫', color: st.on && st.kind !== 'after' ? '#ff7ad8' : '#9aa4b2', small: !st.on, name: 'Eastgate Stadium', desc }];
  },
  // ---------- the music ----------
  audioInit() {
    const A = Audio, c = A.ctx;
    const bus = c.createGain(); bus.gain.value = 0;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = 0.6;
    bus.connect(lp); lp.connect(A.focusF);
    // the stadium's echo: a slap back off the stands
    const dl = c.createDelay(1); dl.delayTime.value = 0.27; const fb = c.createGain(); fb.gain.value = 0.22; const wet = c.createGain(); wet.gain.value = 0.3;
    const dlf = c.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2400;
    bus.connect(dl); dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(wet); wet.connect(lp);
    // the guitars: through a fuzz
    const gtr = c.createGain(); gtr.gain.value = 0.55;
    const ws = c.createWaveShaper(); const n = 1024, curve = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; curve[i] = Math.tanh(x * 6) * 0.8; }
    ws.curve = curve; ws.oversample = '2x';
    const gl = c.createBiquadFilter(); gl.type = 'lowpass'; gl.frequency.value = 3400; gl.Q.value = 0.8;
    gtr.connect(ws); ws.connect(gl); gl.connect(bus);
    this.au = { bus, lp, gtr, next: 0, step: 0, bar: 0, song: null, beatAt: 0, beatN: 0, endHit: false };
  },
  music(dt, st, d) {
    if (!Audio.ready || !Audio.ctx) return;
    if (!this.au) this.audioInit();
    const R = this.au, c = Audio.ctx, now = c.currentTime;
    const S = this.songOf(st), inside = this.inBowl();
    const play = Game.state === 'play' && !!S;
    // loud in the bowl, carrying out over the streets around it (muffled by the stands)
    const lvl = !play ? 0 : inside ? 1 : clamp(1.2 - (d - 60) / 320, 0, 0.7);
    const vol = lvl * 0.42 * (Save.d.settings.music ?? 0.55) / 0.55;
    R.bus.gain.setTargetAtTime(vol, now, 0.15);
    R.lp.frequency.setTargetAtTime(inside ? 16000 : 900, now, 0.3);
    // the tape between the sets: the house music, quietly, in the bowl
    const tape = this.built && st.on && !S && (st.kind === 'doors' || st.kind === 'change' || st.kind === 'after') && d < 200;
    if (tape) { Audio.partyOn = true; Audio.partyLevel = (inside ? 0.28 : 0.1); this.tape = true; }
    else if (this.tape) { this.tape = false; Audio.partyLevel = 0; Audio.partyOn = false; }
    if (!play || lvl <= 0.001) { R.next = 0; R.song = null; return; }
    if (R.song !== S) { R.song = S; R.step = 0; R.bar = 0; R.next = 0; R.endHit = false; R.beatN = 0; }
    if (R.next < now) R.next = now + 0.05;
    const sx = 60 / S.bpm / 4, sec = this.section(st.u);
    while (R.next < now + 0.22) {
      const k = R.step % 16;
      if (k % 4 === 0) { R.beatAt = R.next; R.beatN = R.step / 4; }
      if (sec === 'end') { if (!R.endHit) { R.endHit = true; this.endHit(R.next, S); } }
      else this.step(R, R.next, sx, S, sec);
      R.step++; if (R.step % 16 === 0) R.bar++;
      R.next += sx;
    }
  },
  mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  chord(S, deg, base) {
    const sc = S.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
    const n = i => base + sc[(deg + i) % 7] + 12 * Math.floor((deg + i) / 7);
    return [n(0), n(2), n(4)];
  },
  // one sixteenth of a song
  step(R, t, sx, S, sec) {
    const A = Audio, out = R.bus, k = R.step % 16, bar = R.bar, g = S.genre, ballad = S.ballad;
    const prog = sec === 'chorus' ? S.cp : S.vp, deg = prog[bar % 4];
    const ch = this.chord(S, deg, S.root + 12), bass = S.root + (S.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11])[deg];
    const big = sec === 'chorus', soft = sec === 'intro' || sec === 'bridge';
    // ---- the drums ----
    const kick = (v = 1) => A.tone(t, 125, 0.28, 0.9 * v, 'sine', out, 0.002, 42);
    const snare = (v = 1) => { A.noise(t, 0.16, 0.32 * v, 'bandpass', 1900, 0.8, null, out); A.tone(t, 190, 0.09, 0.22 * v, 'triangle', out, 0.002, 150); };
    const hat = (v = 1, open) => A.noise(t, open ? 0.18 : 0.035, 0.07 * v, 'highpass', 8200, 0.7, null, out);
    if (k === 0 && (big || sec === 'intro') && bar % 4 === 0) A.noise(t, 1.4, 0.13, 'highpass', 4800, 0.6, null, out);
    if (ballad) {
      if (!soft) { if (k === 0) kick(0.7); if (k === 8) snare(0.6); if (k % 4 === 2) hat(0.6); }
    } else if (g === 'rock') {
      if (sec === 'intro' && bar < 1) { if (k % 4 === 0) A.noise(t, 0.05, 0.1, 'highpass', 6000, 0.8, null, out); }
      else {
        if (k === 0 || k === 8 || (big && (k === 10 || k === 6))) kick();
        if (k === 4 || k === 12) snare(big ? 1.1 : 0.9);
        if (k % 2 === 0) hat(big ? 1.1 : 0.8, big && k % 4 === 2);
      }
    } else if (g === 'pop') {
      if (k % 4 === 0 && (big || k % 8 === 0)) kick();
      if (k === 4 || k === 12) { snare(0.8); A.noise(t + 0.01, 0.12, 0.2, 'bandpass', 1300, 1.1, null, out); }
      if (k % 2 === 1) hat(0.7);
    } else if (g === 'synth') {
      if (k === 0 || k === 8 || (big && k === 11)) kick();
      if (k === 4 || k === 12) A.noise(t, 0.38, 0.34, 'bandpass', 1500, 0.6, 700, out);
      if (k % 2 === 0) hat(0.6);
    } else {
      // electro: four on the floor; the bridge builds (a roll, a rising sweep) and the chorus drops
      if (sec === 'bridge') { const roll = R.bar % 4 >= 2 ? 1 : k % 4 === 0; if (roll) snare(0.5 + (R.bar % 4) * 0.15); if (k === 0 && R.bar % 4 === 0) A.noise(t, sx * 64, 0.08, 'bandpass', 400, 2, 6000, out); }
      else {
        if (k % 4 === 0) kick(1.1);
        if (k % 4 === 2) hat(1, true);
        if (k === 4 || k === 12) { snare(0.7); }
      }
    }
    // ---- the bass ----
    if (!(soft && g !== 'synth')) {
      if (g === 'rock') { if (k % 2 === 0) A.synthTo(out, t, bass, sx * 1.8, 0.3, 'sawtooth', 420); }
      else if (g === 'synth') { if (k % 2 === 0) A.synthTo(out, t, bass + (k % 4 === 2 ? 12 : 0), sx * 1.6, 0.26, 'sawtooth', 700); }
      else if (g === 'electro') { if (k % 4 === 2 && sec !== 'bridge') A.synthTo(out, t, bass, sx * 1.7, 0.36, 'sawtooth', 520); }
      else if (k === 0 || k === 6 || k === 10) A.synthTo(out, t, bass, sx * 3, 0.3, ballad ? 'sine' : 'triangle', 600);
    }
    // ---- the chords: guitars, keys, pads ----
    if (g === 'rock' && !ballad) {
      const pc = [bass + 12, bass + 19, bass + 24];
      if (big) { if (k === 0 || k === 6 || k === 8 || k === 14) for (const m of pc) A.synthTo(R.gtr, t, m, sx * (k === 0 || k === 8 ? 5.5 : 2), 0.1, 'sawtooth', 2600); }
      else if (!soft) { if (k % 2 === 0) for (const m of pc.slice(0, 2)) A.synthTo(R.gtr, t, m, sx * 0.8, 0.08, 'sawtooth', 1500); }
      else if (k === 0) for (const m of pc) A.synthTo(R.gtr, t, m, sx * 14, 0.06, 'sawtooth', 1800);
    } else if (ballad) {
      // the piano: the chord broken up in eighths
      if (k % 2 === 0) { const m = ch[(k / 2) % 3] + (k >= 8 ? 12 : 0); A.synthTo(out, t, m, sx * 6, 0.09, 'triangle', 2400); }
      if (k === 0) for (const m of ch) A.synthTo(out, t, m - 12, sx * 15, 0.05, 'sine', 1200);
    } else {
      if (k === 0) for (const m of ch) A.synthTo(out, t, m, sx * 15, g === 'pop' ? 0.05 : 0.045, 'sawtooth', big ? 3200 : 1600);
      if (g === 'synth' || (g === 'electro' && big)) { const m = ch[k % 3] + 12; A.synthTo(out, t, m, sx * 0.9, 0.035, 'square', 2800); }
      if (g === 'pop' && big && (k === 3 || k === 6 || k === 11)) for (const m of ch) A.synthTo(out, t, m + 12, sx * 1.4, 0.03, 'square', 3200);
    }
    // ---- the voice: the verse's tune, then the chorus's, higher; a solo in the bridge ----
    if (k % 2 === 0 && (sec === 'verse' || sec === 'chorus' || sec === 'pre' || sec === 'bridge')) {
      const mel = sec === 'chorus' ? S.cm : S.vm, slot = (bar % 2) * 8 + k / 2, nt = mel[slot];
      if (nt) {
        const sc = S.minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
        const base = S.root + 24 + (this.actOf(this.at()).fem && this.actOf(this.at()).fem[0] ? 5 : 0);
        const m = base + sc[nt.d % 7] + 12 * Math.floor(nt.d / 7);
        if (sec === 'bridge' && !ballad) {
          if (g === 'rock') A.synthTo(R.gtr, t, m + 12, sx * 2 * nt.len, 0.09, 'sawtooth', 3000);
          else A.synthTo(out, t, m + 12, sx * 2 * nt.len, 0.05, 'square', 3600);
        } else if (sec !== 'bridge') this.voice(t, m, sx * 2 * nt.len * 0.95, big ? 0.2 : 0.16, slot);
      }
    }
  },
  // a sung note: a buzz shaped into a vowel, with a little vibrato
  voice(t, midi, dur, vol, i, out) {
    const c = Audio.ctx, R = this.au, f = this.mtof(midi);
    const V = [[730, 1090, 2440], [570, 840, 2410], [530, 1840, 2480], [300, 870, 2240], [660, 1720, 2410]][i % 5];
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.05);
    const lfo = c.createOscillator(); lfo.frequency.value = 5.3; const lg = c.createGain(); lg.gain.value = f * 0.011; lfo.connect(lg); lg.connect(o.frequency);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + Math.max(0.05, dur - 0.06)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.08);
    for (let j = 0; j < 3; j++) {
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = V[j]; bp.Q.value = [7, 9, 11][j];
      const bg = c.createGain(); bg.gain.value = [1.6, 1.0, 0.5][j];
      o.connect(bp); bp.connect(bg); bg.connect(g);
    }
    g.connect(out || R.bus);
    o.start(t); lfo.start(t); o.stop(t + dur + 0.12); lfo.stop(t + dur + 0.12);
  },
  // the last chord, rung out, and the drums' fill into it
  endHit(t, S) {
    const A = Audio, out = this.au.bus;
    A.tone(t, 125, 0.4, 1, 'sine', out, 0.002, 40);
    A.noise(t, 2.2, 0.16, 'highpass', 4500, 0.6, null, out);
    const ch = this.chord(S, S.cp[0], S.root + 12);
    for (const m of ch) A.synthTo(S.genre === 'rock' ? this.au.gtr : out, t, m, 2.6, 0.08, 'sawtooth', 2200);
    A.synthTo(out, t, S.root, 2.4, 0.3, 'sawtooth', 300);
  },
};
// (Stadium.lit calls the material's cache key unbound: a plain material needs its own first)
function gigLit(m, k) { m.customProgramCacheKey = () => 'gigplain'; return Stadium.lit(m, k); }
const _gigC1 = new THREE.Color(), _gigC2 = new THREE.Color(), _gigC3 = new THREE.Color();

// the black boards over the pitch
function makeGigFloor() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1c1d20'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#2c2e33'; g.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(12, 11); t.anisotropy = maxAniso;
  return t;
}
// a guitar (or a bass: longer in the neck): a body, a neck, a headstock, a strap
function makeGigGuitar(col, bass) {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.1 }), wood = new THREE.MeshStandardMaterial({ color: 0x4a2e1a, roughness: 0.6 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.3, 0.05), body); b1.position.set(0, -0.06, 0);
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.05), body); b2.position.set(0.02, 0.14, 0);
  const L = bass ? 0.78 : 0.62;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.05, L, 0.03), wood); neck.position.set(0.0, 0.2 + L / 2, 0.01);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.02), body); head.position.set(0, 0.2 + L + 0.08, 0.01);
  const pick = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.052), new THREE.MeshStandardMaterial({ color: 0xe8e6e0, roughness: 0.5 })); pick.position.set(0.06, -0.04, 0.001);
  g.add(b1, b2, neck, head, pick);
  // (pointing up and to the left, across the body)
  const r = new THREE.Group(); g.rotation.order = 'YZX'; r.add(g); g.rotation.z = Math.PI / 2 - 0.5; g.position.set(0, 0, 0.12);
  const done = new Set();
  r.traverse(o => { if (o.isMesh) { o.castShadow = true; if (!done.has(o.material)) { done.add(o.material); gigLit(o.material, 0.3); } } });
  return r;
}
// the wall behind the band: bars to the beat, rings, the act's name, a field of stars for the slow one; as LEDs
const GIG_WALL_FS = `uniform float uT, uBeat, uE, uMode, uOn; uniform vec3 uC1, uC2; uniform sampler2D uLogo; varying vec2 vUv;
float h1(float x) { return fract(sin(x * 12.9898) * 43758.5453); }
void main() {
  vec2 uv = vUv; vec2 p = (uv - 0.5) * vec2(2.3, 1.0);
  float pulse = exp(-fract(uBeat) * 4.0);
  vec3 col = vec3(0.0);
  if (uMode < 0.5) {
    float bx = floor(uv.x * 28.0), hgt = 0.2 + 0.75 * h1(bx + floor(uBeat * 2.0)) * (0.4 + 0.6 * uE);
    col = mix(uC1, uC2, uv.y) * step(uv.y, hgt) * step(0.18, fract(uv.x * 28.0));
  } else if (uMode < 1.5) {
    float r = length(p), w = fract(r * 2.5 - uT * 0.6 - floor(uBeat) * 0.25);
    col = mix(uC1, uC2, step(0.5, fract(r * 1.25 - uT * 0.3))) * smoothstep(0.42, 0.5, w) * (1.0 - smoothstep(0.5, 0.58, w)) * 2.0;
    col += uC1 * 0.12;
  } else if (uMode < 2.5) {
    vec4 L = texture2D(uLogo, vec2(uv.x, 0.5 + (uv.y - 0.5) * 2.2));
    float inb = step(abs(uv.y - 0.5), 0.227);
    col = mix(uC1 * 0.1, mix(uC1, uC2, uv.x) * 1.6, L.a * inb) + uC2 * 0.08 * sin(uv.y * 40.0 + uT * 3.0);
  } else {
    vec2 g = floor(uv * vec2(90.0, 40.0)); float s = h1(g.x * 7.1 + g.y * 13.7);
    col = vec3(0.9, 0.92, 1.0) * step(0.985, s) * (0.5 + 0.5 * sin(uT * 2.0 + s * 60.0)) * 1.5 + mix(uC1, uC2, uv.y) * 0.1;
  }
  col *= 0.6 + 0.5 * pulse * uE;
  vec2 gp = fract(uv * vec2(240.0, 104.0));
  col *= 0.55 + 0.45 * step(0.22, gp.x) * step(0.22, gp.y);
  gl_FragColor = vec4(col * uOn * 0.5, 1.0);
}`;
// the side screens: the camera's picture (or the act's name before they're on), as a broadcast with a thin frame
const GIG_SCREEN_FS = `uniform sampler2D uFeed, uLogo; uniform float uOn, uLive; varying vec2 vUv;
void main() {
  vec3 col;
  if (uLive > 0.5) col = texture2D(uFeed, vUv).rgb * 1.15;
  else { vec4 L = texture2D(uLogo, vec2(vUv.x, 0.5 + (vUv.y - 0.5) * 1.6)); col = vec3(0.04) + vec3(0.9) * L.a * step(abs(vUv.y - 0.5), 0.3); }
  vec2 gp = fract(vUv * vec2(320.0, 180.0));
  col *= 0.75 + 0.25 * step(0.2, gp.x) * step(0.2, gp.y);
  gl_FragColor = vec4(col * uOn, 1.0);
}`;
// ---------- the camera for the side screens: close-ups of the band, cut every few seconds ----------
const GigCam = {
  on: false, rt: null, cam: null, frame: 0, shot: 0, shotT: 0, eye: new THREE.Vector3(), tgt: new THREE.Vector3(),
  init() {
    if (this.rt) return;
    this.rt = new THREE.WebGLRenderTarget(384, 216, { type: THREE.HalfFloatType });
    this.cam = new THREE.PerspectiveCamera(28, 16 / 9, 0.3, 500);
    Concert.screenU.uFeed.value = this.rt.texture;
  },
  tick(dt) {
    this.shotT -= dt;
    if (this.shotT <= 0) { this.shotT = rand(3, 5.5); this.shot = pick([0, 0, 1, 2, 6, 3]); }
  },
  render() {
    if (!this.on) return;
    this.init();
    if (this.frame++ % 3) return;
    const s = Concert.shotOf(this.shot), cam = this.cam;
    cam.position.set(s[0], s[1], s[2]); cam.lookAt(s[3], s[4], s[5]); cam.updateMatrixWorld();
    const r = renderer, prev = r.getRenderTarget(), sm = r.shadowMap.autoUpdate;
    const vis = Concert.screens.map(m => m.visible);
    for (const m of Concert.screens) m.visible = false;
    Cull.reset && Cull.reset();
    r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, cam);
    r.setRenderTarget(prev); r.shadowMap.autoUpdate = sm;
    Concert.screens.forEach((m, i) => { m.visible = vis[i]; });
  },
};
