// ============================================================
// V217: the Blue Heron water taxis. Three covered launches (the Egret, the Ibis and the Spoonbill: eleven metres
// of teal hull with a yellow stripe, open sides under a white canopy, benches in rows, the pilot at the wheel up
// front) run a loop round the bay from seven in the morning till eleven at night, calling at five landings: a float
// off the end of Beacon Pier (for the beach), the old quay by Lighthouse Marina, Bayview Quay, a jetty off Pelican
// Key's west beach and a landing beside the seaplane jetty on Palm Key. Each landing has the line's sign, a board
// that says when the next boat's due, a bench and a stop on the map. The boats follow the water round the piers and
// the moored boats, slow down coming in, tie up for half a minute while people get off and on (bags, backpacks, the
// odd tourist taking pictures), toot and pull out again, a wake behind them. A boat in their lane and they give way;
// one that's stopped there they go round once the water's clear. None at night, and in a storm they stay tied up.
// At a landing with a boat in, E: where to (or the whole loop), $4 a ride or $12 for the day. You sit aboard and
// the camera's yours; E skips ahead to your stop (or, tied up at a landing on the way, gets you off there).
// Pull a gun aboard (or go for the pilot) and it all goes wrong: people dive over the side or curl up in their
// seats, the pilot throttles back, gets on the radio to the police (a star, two if you hurt him) and goes over the
// side himself, and the boat's yours to drive away: E at the wheel.
// ============================================================
const WTAXI = {
  line: 'Blue Heron', name: 'Blue Heron Water Taxi', fare: 4, pass: 12, hours: [7, 23], dwell: 30,
  // (m/s: open water, coming in to a landing within slowR of it; m/s²: speeding up, slowing down, round the bends)
  cruise: 13, harbor: 5.5, slowR: 70, acc: 0.85, dec: 0.75, latA: 1.4,
  L: 11.2, Wd: 3.3, dY: 0.55, roofY: 2.78,
  boats: ['Egret', 'Ibis', 'Spoonbill'],
  pilots: ['Teo', 'Marisol', 'Dmitri'],
  near: 165, far: 215,
};
// the landings, in the order the boats call at them; each one's stage (the timber the boat ties up against) is laid
// out in WaterTaxi.layout. h: the boats' heading tied up there (they come in and go out the same way)
const WTAXI_STOPS = [
  { id: 'pier', name: 'Beacon Pier', near: 'the pier and Sandline Beach', h: Math.PI / 2 },
  { id: 'marina', name: 'Lighthouse Marina', near: 'the marina and the old quay', h: Math.PI / 2 },
  { id: 'bayview', name: 'Bayview Quay', near: 'Bayview, and the blimp', h: 0 },
  { id: 'pelican', name: 'Pelican Key', near: 'The Salty Pelican', h: 0 },
  { id: 'palm', name: 'Palm Key', near: 'the lodge and the beach', h: Math.PI },
];
// the benches aboard, in the boat's own frame (x to port, z forward): rows of two-seat benches either side of the
// aisle, facing forward; the pilot's seat at the wheel, starboard side up front
const WTAXI_SEATS = [];
for (const z of [1.15, 0.0, -1.15, -2.3]) for (const x of [1.12, 0.62, -0.62, -1.12]) WTAXI_SEATS.push({ x, z: z - 0.06 });
const WTAXI_HELM = { x: -0.62, z: 2.25 };
// what people say: the pilots, and the passengers
const WTAXI_SAY = {
  arrive: ['{stop}! Watch your step, folks.', '{stop}, this is {stop}. Mind the gap.', 'Here we are: {stop}. Take your bags.', '{stop}! Everybody off for {stop}.'],
  depart: ['Hold on to something, folks. Next stop {next}.', 'Lines off! Next stop, {next}.', 'All aboard? Off we go. {next} next.', 'Sit tight, next stop {next}.'],
  last: ['That\'s it for tonight, folks. Everybody off.', 'Last stop for this boat tonight. Mind how you go.'],
  storm: ['Not going out in this. We\'ll sit tight here till it blows over.'],
  board: ['Morning! One for {dest}.', 'Is this the boat to {dest}?', 'Two stops, right?', 'Oh good, we made it.', 'Room up front?', 'Hi! {dest}, please.'],
  ride: ['I could do this every day.', 'Smell that air.', 'Look at the water today.', 'Is that a dolphin? ...No. A bag.', 'Better than sitting in traffic.', 'I always sit on this side.', 'Can you believe people drive?'],
  tourist: ['Get one of me with the lighthouse!', 'Hold still, the light\'s perfect.', 'One more! One more!', 'This one\'s going straight on the wall.'],
  alight: ['Thanks, captain!', 'Have a good one.', 'See you tomorrow.', 'Cheers!'],
  gun: ['He\'s got a gun!', 'Gun! Get down!', 'Oh my God!', 'Over the side, go!', 'Please, please, no!', 'Jump! Just jump!'],
  hands: ['Whoa, whoa! Easy, friend. Easy.', 'Okay! Okay! Nobody needs to get hurt.', 'Take it easy. I\'m just the driver.'],
  radio: ['Mayday, mayday: water taxi {boat} off {where}, a passenger with a gun. Send somebody!', 'Harbor control, this is the {boat}. I\'ve got a gun pulled on my boat off {where}. Police, now!'],
  bail: ['I\'m not dying for a water taxi!', 'She\'s all yours, pal.', 'Nope. Nope. I\'m out.'],
  hit: ['Ow! What the hell, man?', 'Hey! I\'m driving here!'],
};
// the boat: a covered passenger launch (a boat type of its own, so it drives like the others once it's yours)
VTYPES.wtaxi = Object.assign({}, BOAT_BASE, { name: 'Blue Heron Water Taxi', style: 'boat', L: WTAXI.L, Wd: WTAXI.Wd, mass: 9000, thrust: 5.0, dragQ: 0.017, turn: 0.55, vmax: 15, colors: ['#f4f4f0'], cyl: 6, wtaxi: true, fb: 1.2 });
{
  // (the fields 05c_carphysics.js works out for every type, which this one came after)
  const t = VTYPES.wtaxi;
  t.key = 'wtaxi'; t.ohF = 0.78; t.ohR = 0.78; t.tireW = 0.24; t.wbase = t.L - t.ohF - t.ohR; t.b = t.fw * t.wbase; t.a = t.wbase - t.b;
  t.I = t.mass * (t.L * t.L + t.Wd * t.Wd) / 12; t.mo = (t.L / 2 - t.ohR) - t.b; t.rev = 3.3; t.top = estimateTop(t);
}
// its body, in the cars' model format (paint, glass, trim, lights: 06h_boats.js has the others)
function wtaxiModel() {
  const L2 = WTAXI.L / 2, Wh = WTAXI.Wd / 2, dY = WTAXI.dY, RY = WTAXI.roofY;
  const G = { p: new IdxGeo(), g: new IdxGeo(), d: new IdxGeo() }, lit = new GeoBuilder();
  const white = C(0xffffff), teal = C(0x14808f), deep = C(0x123a48), yellow = C(0xf2c12e), teak = C(0xb48a58), varn = C(0x9a6a3a), chrome = C(0xc8ccd2), dark = C(0x1a1b1d), orange = C(0xf26a1b), glassC = C(0x22303a), grey = C(0x5e6166);
  const lightParts = {};
  const light = (name, x, y, z, r, col) => { const st = lit.p.length / 3; lit.box(x - r, x + r, y - r, y + r, z - r, z + r, col, true); (lightParts[name] = lightParts[name] || []).push([st, lit.p.length / 3]); };
  const tube = (g, x0, y0, z0, x1, y1, z1, r, col) => {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dy, dz);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    g.addGeo(new THREE.CylinderGeometry(r, r, len, 8), col, new THREE.Matrix4().compose(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), q, new THREE.Vector3(1, 1, 1)));
  };
  // the hull, lofted stern to bow (y = 0 the waterline): full and beamy, a high bow; teal topsides with the yellow
  // stripe, a white sheer, white boot top, dark below the waterline
  const h = (z, w, y0, y1, e) => ({ z, w, y0, y1, e, eb: 1.3 });
  const hull = [h(-L2, Wh * 0.95, -0.38, 1.0, 4.2), h(-L2 + 0.35, Wh, -0.52, 1.02, 4.2), h(-L2 * 0.2, Wh, -0.6, 1.04, 4), h(L2 * 0.45, Wh * 0.96, -0.52, 1.1, 3.6), h(L2 * 0.75, Wh * 0.72, -0.3, 1.18, 3), h(L2 * 0.93, Wh * 0.3, 0.1, 1.26, 2.4), h(L2, 0.04, 0.5, 1.28, 2)];
  airLoft(G, hull, 28, null, (x, y) => (y > 0.88 ? white : y > 0.62 && y < 0.72 ? yellow : y > 0.16 ? teal : y > 0.02 ? white : deep));
  // the deck inside the gunwale, the cap rail along the top of it
  airBox(G.d, -Wh + 0.14, Wh - 0.14, dY - 0.02, dY + 0.02, -L2 + 0.28, L2 * 0.76, teak);
  for (const sd of [1, -1]) tube(G.d, sd * (Wh - 0.06), 1.02, -L2 + 0.2, sd * (Wh * 0.72 - 0.06), 1.19, L2 * 0.75, 0.05, varn);
  // the canopy: posts up from the gunwale, the roof (white, a teal band round its edge), the windscreen up front
  const zr0 = -3.25, zr1 = 3.45, px = Wh - 0.16;
  for (const z of [-3.1, -1.75, -0.6, 0.55, 1.7, 3.2]) for (const sd of [1, -1]) tube(G.d, sd * px, dY, z, sd * (px - 0.05), RY, z, 0.045, chrome);
  airBox(G.p, -Wh - 0.02, Wh + 0.02, RY, RY + 0.1, zr0, zr1, white);
  airBox(G.p, -Wh - 0.04, Wh + 0.04, RY - 0.16, RY + 0.01, zr0 - 0.02, zr0 + 0.08, teal);
  airBox(G.p, -Wh - 0.04, Wh + 0.04, RY - 0.16, RY + 0.01, zr1 - 0.08, zr1 + 0.02, teal);
  for (const sd of [1, -1]) airBox(G.p, sd * (Wh + 0.01) - 0.03, sd * (Wh + 0.01) + 0.03, RY - 0.16, RY + 0.01, zr0, zr1, teal);
  airQuad(G.g, [-Wh + 0.2, 1.2, 3.55], [Wh - 0.2, 1.2, 3.55], [Wh - 0.18, RY - 0.18, 3.38], [-Wh + 0.18, RY - 0.18, 3.38], white, [0, 0.2, 1]);
  airBox(G.d, -Wh + 0.16, Wh - 0.16, 1.14, 1.22, 3.48, 3.62, white);
  // the wheel: a console on the starboard side up front, its dash, the wheel; the pilot's seat on a pedestal
  airBox(G.p, -1.1, -0.15, dY, dY + 0.92, 2.75, 3.3, white);
  airQuad(G.d, [-1.08, dY + 0.92, 2.78], [-0.17, dY + 0.92, 2.78], [-0.17, dY + 1.0, 3.25], [-1.08, dY + 1.0, 3.25], dark, [0, 1, -0.3]);
  G.d.addGeo(new THREE.TorusGeometry(0.22, 0.025, 6, 18), dark, M4(-0.62, dY + 0.98, 2.7, -0.75, 0, 0));
  airCyl(G.d, -0.62, dY, dY + 0.38, 2.12, 0.06, grey, 8);
  airBox(G.d, -0.85, -0.39, dY + 0.38, dY + 0.47, 1.95, 2.35, dark);
  // the benches: a slatted seat and back each, in rows either side of the aisle (the front row to port only: the
  // wheel's to starboard)
  for (const z of [1.15, 0.0, -1.15, -2.3]) for (const sd of [1, -1]) {
    const x0 = sd > 0 ? 0.3 : -1.42, x1 = sd > 0 ? 1.42 : -0.3;
    airBox(G.d, x0, x1, dY + 0.4, dY + 0.47, z - 0.24, z + 0.2, varn);
    airBox(G.d, x0, x1, dY + 0.47, dY + 0.98, z - 0.3, z - 0.24, varn);
    for (const xx of [x0 + 0.06, x1 - 0.06]) airBox(G.d, xx - 0.03, xx + 0.03, dY, dY + 0.4, z - 0.2, z + 0.16, chrome);
  }
  // the open stern deck: a locker across the transom, the boarding steps either side
  airBox(G.d, -Wh + 0.25, Wh - 0.25, dY, dY + 0.42, -L2 + 0.3, -L2 + 0.85, white);
  for (const sd of [1, -1]) airBox(G.d, sd * (Wh - 0.42) - 0.24, sd * (Wh - 0.42) + 0.24, dY, dY + 0.22, -3.6, -3.2, grey);
  // life rings on the aft posts, white fenders hung over the sides
  for (const sd of [1, -1]) G.d.addGeo(new THREE.TorusGeometry(0.28, 0.07, 6, 14), orange, M4(sd * (Wh + 0.02), dY + 1.25, -1.75, 0, Math.PI / 2, 0));
  for (const z of [-3.6, -1.2, 1.2]) for (const sd of [1, -1]) airCyl(G.d, sd * (Wh + 0.1), 0.25, 0.85, z, 0.12, white, 8);
  // lights: red to port, green to starboard on the canopy's front corners, white on the roof, a lamp at the bow;
  // the lamps under the canopy (lit after dark)
  light('navR', Wh + 0.02, RY - 0.08, zr1 - 0.1, 0.06, C(0xff2a20)); light('navG', -Wh - 0.02, RY - 0.08, zr1 - 0.1, 0.06, C(0x30ff60));
  light('navW', 0, RY + 0.3, zr1 - 0.4, 0.07, C(0xffffff)); light('head', 0, 1.35, L2 - 0.15, 0.08, C(0xfff4d0));
  for (const z of [-2.2, 0, 2.2]) light('cabin', 0, RY - 0.03, z, 0.09, C(0x403828));
  tube(G.d, 0, RY + 0.1, zr1 - 0.4, 0, RY + 0.3, zr1 - 0.4, 0.025, chrome);
  const paint = G.p.build(), glassG = G.g.build(), trim = G.d.build();
  const top = new Float32Array(25); for (let i = 0; i < 25; i++) top[i] = 1.0;
  return {
    paint, glass: glassG, trim, lit: lit.build(), shadow: paint, lightParts, roofY: RY + 0.1, top, decal: null, bars: [],
    turret: null, hideRider: false, wtaxi: true,
    // (bullets: the hull stops them, the open sides under the canopy don't)
    boxes: [[-Wh, Wh, -0.6, 1.05, -L2, L2], [-Wh, Wh, 1.05, RY, zr0, zr1]],
    doorStart: { paint: paint.index.count, glass: glassG.index.count, trim: trim.index.count },
    door: { x: Wh, za: 0.5, zb: -0.5 },
    wheels: [], seat: [WTAXI_HELM.x, dY + 0.47, WTAXI_HELM.z], rim: 'steel', hiQ: false,
  };
}

const WaterTaxi = {
  ready: false, boats: [], stops: WTAXI_STOPS, path: null, ride: null, deck: null, t: 0, etaC: new Map(), fx: 0,
  S() { return Save.d.wtaxi || (Save.d.wtaxi = { rides: 0, spent: 0, passDay: -1, jacked: 0 }); },
  hasPass() { return this.S().passDay === (Save.d.day || 0); },
  // (a storm or a hurricane: they stay tied up)
  rough() { return (typeof Weather !== 'undefined' && (Weather.storm > 0.3 || Weather.rain > 0.8)) || (typeof Hurricane !== 'undefined' && Hurricane.on); },
  hours() { const h = Time.hour; return h >= WTAXI.hours[0] && h < WTAXI.hours[1]; },
  service() { return this.hours() && !this.rough(); },
  init() {
    if (this.ready) return;
    this.layout();
    this.buildRoute();
    this.buildArt();
    this.makeBoats();
    this.ready = true;
  },
  // ---------- the landings ----------
  // a stage each: its timber (x0..z1, at height y), the side the boat lies along (face: N S E W), how people come
  // and go (walk: a ramp or a walkway onto it, as walkable floors; cut: the quay wall opened up where it joins),
  // the boat's berth alongside it, the board, the sign and the bench, where people wait, the way off it
  layout() {
    const [pier, marina, bay, pel, palm] = this.stops, D = PIER.d;
    // Beacon Pier: a float off the south end of the pier, a gangway down to it through the end rail
    Object.assign(pier, { stage: { x0: 816, x1: 840, z0: 1091, z1: 1096 }, y: -0.2, face: 'S',
      walks: [{ x0: 830.45, x1: 832.55, z0: D.z1 - 0.05, z1: 1091.05, ya: PIER.y, yb: -0.2, axis: 'z' }],
      board: { x: 838.7, z: 1093.4, h: -Math.PI / 2 }, sign: { x: 817.2, z: 1093.4, h: Math.PI / 2 }, bench: { x: 822.5, z: 1091.6, h: 0 },
      ask: { x: 831.5, z: 1093.2 }, exit: [[831.5, 1089.5], [831.5, 1081.5], [831.5, 1060], [831.5, 1012], [831.5, 995]] });
    // Lighthouse Marina: on the old quay just east of the marina's long pier, out over the water at the quay's height
    Object.assign(marina, { stage: { x0: 1086, x1: 1102, z0: QUAY_S + 4, z1: QUAY_S + 10 }, y: CURB, face: 'S', walks: [],
      cut: { kind: 'x', x0: 1088, x1: 1100 },
      board: { x: 1100.7, z: QUAY_S + 6.8, h: -Math.PI / 2 }, sign: { x: 1087.3, z: QUAY_S + 6.8, h: Math.PI / 2 }, bench: { x: 1091.5, z: QUAY_S + 4.55, h: 0 },
      ask: { x: 1094, z: QUAY_S + 7.2 }, exit: [[1094, QUAY_S + 2], [1094, QUAY_S - 6], [1076, QUAY_S - 12], [1056, QUAY_S - 14]] });
    // Bayview Quay: out from the bay's east quay, south of the blimp's mast
    Object.assign(bay, { stage: { x0: BAY_QX - 10, x1: BAY_QX, z0: 1330, z1: 1350 }, y: CURB, face: 'W', walks: [],
      cut: { kind: 'z', z0: 1330, z1: 1350 },
      board: { x: BAY_QX - 8.6, z: 1348.7, h: Math.PI }, sign: { x: BAY_QX - 8.6, z: 1331.3, h: 0 }, bench: { x: BAY_QX - 3.2, z: 1346.6, h: -Math.PI / 2 },
      ask: { x: BAY_QX - 5.5, z: 1340 }, exit: [[BAY_QX + 3, 1340], [BAY_QX + 12, 1342], [BAY_QX + 20, 1360], [BAY_QX + 21, 1400]] });
    // Pelican Key: a jetty out from the west beach, south of the old pilings, a T-head at its end
    {
      const zc = 2446, y = 0.45;
      // (where the beach comes up to the jetty's height, walking in from the water along its line)
      let root = 1508;
      for (let x = 1508; x < 1600; x += 0.5) { const g = pelicanHeight(x, zc); if (g !== undefined && g >= y - 0.05) { root = x + 1.5; break; } }
      Object.assign(pel, { stage: { x0: 1504, x1: 1508.2, z0: zc - 10, z1: zc + 10 }, y, face: 'W',
        walks: [{ x0: 1508.1, x1: root, z0: zc - 1.2, z1: zc + 1.2, y }],
        board: { x: 1507.4, z: zc + 8.6, h: -Math.PI / 2 }, sign: { x: 1507.4, z: zc - 8.6, h: -Math.PI / 2 }, bench: { x: 1507.6, z: zc - 4.2, h: -Math.PI / 2 },
        ask: { x: 1505.8, z: zc }, exit: [[1509.5, zc], [root - 1, zc], [root + 8, zc - 3], [root + 20, zc - 14]], root });
    }
    // Palm Key: a landing on the east side of the seaplane jetty, the jetty's height
    {
      const J = PK.jetty, y = PK.deck;
      Object.assign(palm, { stage: { x0: J.x1 - 0.05, x1: J.x1 + 4, z0: J.z0 + 14, z1: J.z0 + 30 }, y, face: 'E', walks: [],
        board: { x: J.x1 + 0.6, z: J.z0 + 15.3, h: Math.PI / 2 }, sign: { x: J.x1 + 0.6, z: J.z0 + 28.7, h: Math.PI / 2 }, bench: { x: J.x1 + 3.4, z: J.z0 + 17.6, h: -Math.PI / 2 },
        ask: { x: J.x1 + 2, z: J.z0 + 22 }, exit: [[J.x, J.z0 + 22], [J.x, J.z1 - 1], [J.x + 3, J.z1 + 10], [J.x + 8, J.z1 + 22]] });
    }
    for (const [i, st] of this.stops.entries()) {
      st.i = i;
      const Sg = st.stage, f = [Math.sin(st.h), Math.cos(st.h)];
      // the berth: alongside the face, its middle level with the stage's middle
      const mx = (Sg.x0 + Sg.x1) / 2, mz = (Sg.z0 + Sg.z1) / 2, off = 0.35 + WTAXI.Wd / 2;
      st.B = st.face === 'S' ? { x: mx, z: Sg.z1 + off } : st.face === 'N' ? { x: mx, z: Sg.z0 - off } : st.face === 'W' ? { x: Sg.x0 - off, z: mz } : { x: Sg.x1 + off, z: mz };
      st.f = f;
      // (which side of the boat the stage is on: 1 port, -1 starboard)
      const pxd = Math.cos(st.h), pzd = -Math.sin(st.h);
      st.side = Math.sign((mx - st.B.x) * pxd + (mz - st.B.z) * pzd) || 1;
      // where people step across: off the stage's edge by the boat's boarding steps (3.4 m aft of her middle)
      const gx = st.B.x + pxd * st.side * (WTAXI.Wd / 2 + 0.95) - f[0] * 3.4, gz = st.B.z + pzd * st.side * (WTAXI.Wd / 2 + 0.95) - f[1] * 3.4;
      st.step = { x: gx, z: gz };
      st.waitAt = [];
      for (let k = 0; k < 6; k++) {
        const along = -4.5 + k * 1.6 + (k % 2) * 0.3, inn = 1.4 + (k % 3) * 0.55;
        st.waitAt.push({ x: st.B.x + f[0] * along + pxd * st.side * (WTAXI.Wd / 2 + 0.35 + inn), z: st.B.z + f[1] * along + pzd * st.side * (WTAXI.Wd / 2 + 0.35 + inn), h: Math.atan2(-pxd * st.side, -pzd * st.side) });
      }
    }
    this.solid();
  },
  // what's walkable and what's in the way: the stages and their walks as floors, rails round their edges (high and
  // invisible where the bay is a floor to the game, east of the jetty; low ones, a skirt down to the bottom, where
  // the water's real), the quay walls opened up where the stages join them
  solid() {
    const add = (o) => { o.isBox = true; City.boxes.push(o); Grid.add(o, o.x0, o.z0, o.x1, o.z1); return o; };
    const t = 0.15;
    for (const st of this.stops) {
      const Sg = st.stage, y = st.y, real = Sg.x1 < JX0 || Sg.z0 > QUAY_S2 + 4;
      const top = real ? y + 1.1 : CURB + 2.2, sk = real ? -14 : -6;
      City.slabs.push({ x0: Sg.x0, x1: Sg.x1, z0: Sg.z0, z1: Sg.z1, y, wtaxi: true });
      for (const w of st.walks) City.slabs.push(Object.assign({ wtaxi: true }, w));
      st.walls = [];
      const wall = (x0, x1, z0, z1, h = top) => st.walls.push(add({ x0, x1, z0, z1, h, kind: 'solid', y0: sk }));
      // (each edge of the stage but the one it's joined to land by; that one's open only where a walk meets it)
      const open = { pier: 'N', marina: 'N', bayview: 'E', pelican: 'E', palm: 'W' }[st.id];
      const gaps = (a0, a1, list) => { const out = []; let a = a0; for (const [g0, g1] of list.sort((p, q) => p[0] - q[0])) { if (g0 > a) out.push([a, g0]); a = Math.max(a, g1); } if (a < a1) out.push([a, a1]); return out; };
      for (const e of ['N', 'S', 'E', 'W']) {
        if (e === open && (st.id === 'bayview' || st.id === 'palm' || st.id === 'marina')) continue;
        const ns = e === 'N' || e === 'S', a0 = ns ? Sg.x0 : Sg.z0, a1 = ns ? Sg.x1 : Sg.z1;
        const list = e === open ? st.walks.map(w => ns ? [w.x0, w.x1] : [w.z0, w.z1]) : [];
        for (const [g0, g1] of gaps(a0, a1, list)) {
          if (e === 'N') wall(g0, g1, Sg.z0 - t, Sg.z0); else if (e === 'S') wall(g0, g1, Sg.z1, Sg.z1 + t);
          else if (e === 'W') wall(Sg.x0 - t, Sg.x0, g0, g1); else wall(Sg.x1, Sg.x1 + t, g0, g1);
        }
      }
      // (the walks' own sides)
      for (const w of st.walks) {
        const hw = w.axis === 'z' ? Math.max(w.ya, w.yb) + 1.1 : (w.y || y) + 1.1;
        if (w.axis === 'z' || w.x1 - w.x0 < w.z1 - w.z0) { wall(w.x0 - t, w.x0, w.z0, w.z1, hw); wall(w.x1, w.x1 + t, w.z0, w.z1, hw); }
        else { wall(w.x0, w.x1, w.z0 - t, w.z0, hw); wall(w.x0, w.x1, w.z1, w.z1 + t, hw); }
      }
      // (the bench and the board stand on it)
      st.walls.push(add({ x0: st.bench.x - (Math.abs(Math.cos(st.bench.h)) > 0.5 ? 0.85 : 0.3), x1: st.bench.x + (Math.abs(Math.cos(st.bench.h)) > 0.5 ? 0.85 : 0.3), z0: st.bench.z - (Math.abs(Math.cos(st.bench.h)) > 0.5 ? 0.3 : 0.85), z1: st.bench.z + (Math.abs(Math.cos(st.bench.h)) > 0.5 ? 0.3 : 0.85), h: y + 0.5, kind: 'prop' }));
      for (const q of [st.board, st.sign]) st.walls.push(add({ x0: q.x - 0.2, x1: q.x + 0.2, z0: q.z - 0.2, z1: q.z + 0.2, h: y + 2.4, kind: 'solid' }));
    }
    // the gangway through the end of Beacon Pier: its end rail opened up there
    {
      const D = PIER.d, w = this.stops[0].walks[0];
      const r = City.boxes.find(b => b.kind === 'solid' && Math.abs(b.z0 - (D.z1 - 0.1)) < 0.01 && Math.abs(b.x0 - D.x0) < 0.01 && Math.abs(b.x1 - D.x1) < 0.01);
      if (r) { const x1 = r.x1; r.x1 = w.x0; add({ x0: w.x1, x1, z0: r.z0, z1: r.z1, h: r.h, kind: r.kind, y0: r.y0 }); }
    }
    // the quays: open where the marina's and Bayview's stages join them
    {
      const M = this.stops[1], q = City.boxes.find(b => b.kind === 'wall' && b.z0 === QUAY_S && b.z1 === QUAY_S + 4 && b.x0 <= M.cut.x0 && b.x1 >= M.cut.x1 && !b.sea);
      if (q) { const x1 = q.x1; q.x1 = M.cut.x0; add({ x0: M.cut.x1, x1, z0: q.z0, z1: q.z1, h: q.h, kind: 'wall' }); }
      const Bv = this.stops[2], q2 = BAY_EAST && City.boxes.find(b => b.kind === 'wall' && b.x0 === BAY_QX - 4 && b.x1 === BAY_QX && b.z0 <= Bv.cut.z0 && b.z1 >= Bv.cut.z1);
      if (q2) { const z1 = q2.z1; q2.z1 = Bv.cut.z0; add({ x0: q2.x0, x1: q2.x1, z0: Bv.cut.z1, z1, h: q2.h, kind: 'wall' }); }
    }
  },
  // ---------- the route ----------
  // one closed curve round the bay through every berth (straight for 20 m either side of each, so the boat lies
  // alongside the stage as it slows), the ways between kept clear of the land, the piers and the moored boats;
  // sampled every metre with its heading, a speed limit (the bends, slow near the landings) and the speed it can
  // brake down to in time for what's ahead
  legs: [
    // pier -> marina: round the end of the jetty, south of the marina's long pier and the cruise boat, up to the quay
    [[884, 1112], [960, 1122], [1030, 1098], [1048, 1062], [1062, 1030]],
    // marina -> Bayview: along the old quay, down the bay's east side
    [[1160, 1022], [1265, 1062], [1352, 1152], [1388, 1262]],
    // Bayview -> Pelican Key: south out of the bay past the coast's corner, round the west side of the old pilings
    [[1388, 1520], [1385, 1800], [1386, 1990], [1414, 2190], [1458, 2350], [1488, 2398]],
    // Pelican Key -> Palm Key: south of the jetty and out west across the open sea, into the lagoon by the jetty
    [[1500, 2492], [1460, 2545], [1300, 2600], [1000, 2665], [700, 2735], [520, 2790], [462, 2802]],
    // Palm Key -> Beacon Pier: north up the open sea, west of the pier, round into the float
    [[446, 2700], [520, 2350], [640, 1900], [740, 1480], [782, 1200], [790, 1128]],
  ],
  buildRoute() {
    const pts = [], V = (x, z) => new THREE.Vector3(x, 0, z), E = 20;
    this.stops.forEach((st, i) => {
      const { B, f } = st;
      for (const k of [-E, -E / 2, 0, E / 2, E]) pts.push(V(B.x + f[0] * k, B.z + f[1] * k));
      for (const [x, z] of this.legs[i]) pts.push(V(x, z));
    });
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal'); curve.arcLengthDivisions = 6000;
    const len = curve.getLength(), n = Math.ceil(len), ds = len / n;
    const x = new Float32Array(n), z = new Float32Array(n), hd = new Float32Array(n), cap = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / n), tg = curve.getTangentAt(i / n); x[i] = p.x; z[i] = p.z; hd[i] = Math.atan2(tg.x, tg.z); }
    // (each stop where the curve passes its berth)
    const stopS = this.stops.map(st => { let bi = 0, bd = Infinity; for (let i = 0; i < n; i++) { const d = d2(x[i], z[i], st.B.x, st.B.z); if (d < bd) { bd = d; bi = i; } } return bi * ds; });
    // the speed limit: the bend (from the turn over a few metres either side), slow near any landing
    for (let i = 0; i < n; i++) {
      const a = hd[(i - 3 + n) % n], b = hd[(i + 3) % n], k = Math.abs(wrapAngle(b - a)) / (6 * ds);
      let v = Math.min(WTAXI.cruise, k > 1e-4 ? Math.sqrt(WTAXI.latA / k) : WTAXI.cruise);
      for (const st of this.stops) if (d2(x[i], z[i], st.B.x, st.B.z) < WTAXI.slowR * WTAXI.slowR) v = Math.min(v, WTAXI.harbor);
      cap[i] = Math.max(2, v);
    }
    // (and the speed it can be doing here and still slow down in time for every limit ahead: twice round, backwards)
    for (let r = 0; r < 2; r++) for (let i = n - 1; i >= 0; i--) cap[i] = Math.min(cap[i], Math.sqrt(cap[(i + 1) % n] ** 2 + 2 * WTAXI.dec * ds));
    this.path = { curve, len, n, ds, x, z, hd, cap, stopS };
  },
  // where along the route s is: x, z, heading (into out)
  at(s, out) {
    const R = this.path, u = (((s % R.len) + R.len) % R.len) / R.ds, i = Math.floor(u) % R.n, j = (i + 1) % R.n, f = u - Math.floor(u);
    out.x = R.x[i] + (R.x[j] - R.x[i]) * f; out.z = R.z[i] + (R.z[j] - R.z[i]) * f; out.h = R.hd[i] + wrapAngle(R.hd[j] - R.hd[i]) * f;
    return out;
  },
  capAt(s) { const R = this.path, i = Math.floor((((s % R.len) + R.len) % R.len) / R.ds) % R.n; return R.cap[i]; },
  ahead(s0, s1) { const L = this.path.len; return ((s1 - s0) % L + L) % L; },
  // ---------- the boats ----------
  makeBoats() {
    this.boats = WTAXI.boats.map((name, k) => ({ k, name, pilot: WTAXI.pilots[k], v: null, s: 0, vel: 0, ph: 'dwell', at: 0, to: 1, t: WTAXI.dwell, pax: [], gone: false, look: this.pilotLook(k), said: 0 }));
    // spaced out evenly round the loop: the time round it once, from running one round
    const probe = { s: this.path.stopS[0], vel: 0, ph: 'dwell', at: 0, to: 1, t: WTAXI.dwell };
    let T = 0; for (; T < 4000; T += 0.25) { this.simStep(probe, 0.25, true); if (T > 60 && probe.ph === 'dwell' && probe.at === 0) break; }
    this.loopT = T;
    this.boats.forEach((b, k) => {
      Object.assign(b, { s: this.path.stopS[0], vel: 0, ph: 'dwell', at: 0, to: 1, t: WTAXI.dwell });
      for (let t = 0; t < k / this.boats.length * T; t += 0.25) this.simStep(b, 0.25, true);
    });
    // (out of hours: each lies up at the landing it was making for)
    if (!this.service()) for (const b of this.boats) this.layUp(b);
    for (const b of this.boats) this.spawnBoat(b);
  },
  pilotLook(k) {
    return fillLook([{ fem: false, shirt: '#f2efe6', pants: '#1d2c4a', hat: 'cap', glasses: true, jacket: false, carry: null, phone: false, backpack: false, wealth: 1 },
      { fem: true, shirt: '#1a7f8e', pants: '#f2efe6', hat: 'cap', glasses: false, jacket: false, carry: null, phone: false, backpack: false, wealth: 1 },
      { fem: false, shirt: '#14808f', pants: '#2a2d33', hat: false, glasses: true, jacket: false, carry: null, phone: false, backpack: false, wealth: 1, beardAmt: 0.8 }][k % 3]);
  },
  // one step of a boat's run (pure numbers: the same for the boats, the waits worked out ahead and a skip):
  // tied up for its half a minute, then out to the next landing at the route's speeds, braking to a stop at it
  simStep(b, dt, any) {
    const svc = any || this.service();
    if (b.ph === 'dwell') {
      b.t -= dt;
      if (b.t <= 0) { if (svc) { b.ph = 'run'; b.to = (b.at + 1) % this.stops.length; b.departed = true; } else b.ph = 'laid'; }
      return;
    }
    if (b.ph === 'laid') { if (svc) { b.ph = 'dwell'; b.t = 15; } return; }
    if (b.ph !== 'run') return;
    // (a boat in her lane, yield metres of water between them: she brakes to stop eighteen metres short of it)
    if (b.yield) {
      const vt = Math.sqrt(2 * 2.5 * Math.max(0, b.yield - 18));
      b.vel = Math.max(0, Math.max(b.vel - 4 * dt, Math.min(b.vel, vt)));
      b.s = (b.s + Math.min(b.vel * dt, Math.max(0, this.ahead(b.s, this.path.stopS[b.to]) - 0.1))) % this.path.len;
      return;
    }
    // (another boat tied up there: she waits off the landing, 35 m short, till it's free)
    const hold = b.hold ? 35 : 0, st = this.path.stopS[b.to], d = this.ahead(b.s, st) - hold;
    if (hold && (d < 0.05 || d > this.path.len - 60)) { b.vel = 0; return; }
    const vt = Math.min(this.capAt(b.s), b.pass ? 3.5 : Infinity, Math.sqrt(2 * WTAXI.dec * Math.max(0, d)) + (hold ? 0 : 0.25));
    b.vel = vt > b.vel ? Math.min(vt, b.vel + WTAXI.acc * dt) : vt;
    const step = b.vel * dt;
    if (hold && step >= d) { b.s = (b.s + d) % this.path.len; b.vel = 0; return; }
    if (step >= d || d < 0.05) { b.s = st; b.vel = 0; b.at = b.to; b.arrived = true; if (svc) { b.ph = 'dwell'; b.t = WTAXI.dwell; } else b.ph = 'laid'; }
    else b.s = (b.s + step) % this.path.len;
  },
  // out of hours (or the weather): straight to the next landing that's free, and tied up there
  layUp(b) {
    if (b.ph === 'dwell') { b.ph = 'laid'; return; }
    if (b.ph !== 'run') return;
    let to = b.to;
    for (let k = 0; k < this.stops.length && this.boats.some(o => o !== b && !o.gone && (o.ph === 'laid' || o.ph === 'dwell') && o.at === to); k++) to = (to + 1) % this.stops.length;
    b.s = this.path.stopS[to]; b.vel = 0; b.at = to; b.to = to; b.ph = 'laid';
  },
  // the boat in the water: a vehicle of its own type, moved along the route by this (not by the boats' physics:
  // v.remote, as a friend's car is), so the people aboard stay where they are
  spawnBoat(b) {
    if (b.v && !b.v.removed) return b.v;
    if (!CarModels.wtaxi || !CarModels.wtaxi.wtaxi) CarModels.wtaxi = this.model || (this.model = wtaxiModel());
    const p = this.at(b.s, this._p || (this._p = {}));
    const v = b.v = Vehicles.spawn('wtaxi', p.x, p.z, p.h, { color: '#f4f4f0' });
    v.remote = this; v.staffCar = true; v.missionCar = true; v.traffic = false; v.ai = null; v.locked = true; v.alarm = false; v.parked = false; v.counted = true;
    v.driver = 'npc'; v.drvLook = b.look; v.hideDriver = false; v.wtaxi = b;
    v.step = (h) => this.pose(b, h);
    this.dress(v, b);
    this.pose(b, 0);
    return v;
  },
  // its names: BLUE HERON round the canopy, hers on the transom; the cabin lamps; a couple of bags on the stern deck
  dress(v, b) {
    const Wh = WTAXI.Wd / 2, RY = WTAXI.roofY;
    const band = this.bandM || (this.bandM = new THREE.MeshStandardMaterial({ map: this.canvasTex(1024, 64, (g, w, h) => {
      g.fillStyle = '#14808f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 44px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('BLUE HERON  ·  WATER TAXI  ·  COBALT BAY', w / 2, h / 2 + 2, w - 20);
    }), roughness: 0.6 }));
    for (const sd of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.15), band); m.position.set(sd * (Wh + 0.08), RY - 0.075, 0.1); m.rotation.y = sd * Math.PI / 2; v.body.add(m); }
    const nameT = this.canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#123a48'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c12e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 54px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(b.name.toUpperCase() + '  ·  COBALT BAY', w / 2, h / 2 + 2, w - 24); });
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.45), new THREE.MeshStandardMaterial({ map: nameT, roughness: 0.6 })); nm.position.set(0, 0.6, -WTAXI.L / 2 - 0.02); nm.rotation.y = Math.PI; v.body.add(nm);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.15), new THREE.MeshStandardMaterial({ map: this.canvasTex(512, 40, (g, w, h) => { g.fillStyle = '#14808f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 30px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('WATER TAXI', w / 2, h / 2 + 1); }), roughness: 0.6 }));
    front.position.set(0, RY - 0.075, 3.48); v.body.add(front);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(WTAXI.Wd - 0.4, 6.0), new THREE.MeshBasicMaterial({ color: 0x000000 })); glow.rotation.x = Math.PI / 2; glow.position.set(0, RY - 0.012, 0.1); v.body.add(glow); v.wtGlow = glow;
    const lug = new THREE.Group(), cases = [['#1d2c4a', 0.62, 0.42, 0.26], ['#7a4a2a', 0.5, 0.36, 0.24], ['#c0392b', 0.44, 0.3, 0.22]];
    cases.forEach(([col, hgt, wd, dp], i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(wd, hgt, dp), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 })); m.position.set(-0.9 + i * 0.55, WTAXI.dY + hgt / 2, -4.45 + (i % 2) * 0.08); lug.add(m); });
    lug.visible = false; v.body.add(lug); v.wtLug = lug;
  },
  canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = typeof maxAniso !== 'undefined' ? maxAniso : 1; return t; },
  // every physics step (Vehicles.update, before you and the people move): the boat where its run has it, riding the
  // swell, the people aboard in their places
  pose(b, h) {
    const v = b.v; if (!v || v.removed) return;
    if (v.dead) { this.sinking(b, h); return; }
    const p = this.at(b.s, this._q || (this._q = {})), t = Game.time;
    // (going round something: off to the side of her line, turned along the way round)
    if (b.pass) { const off = this.offAt(b.pass, b.s), sl = (this.offAt(b.pass, b.s + 1) - this.offAt(b.pass, b.s - 1)) / 2; p.x += Math.cos(p.h) * off; p.z -= Math.sin(p.h) * off; p.h += Math.atan(sl); }
    const ws = Boat.water(p.x, p.z) > -50 ? Boat.water(p.x, p.z) : WATER_Y;
    const still = !!(this.deck && this.deck.b === b);
    const wave = still ? 0 : Math.sin(t * 1.3 + p.x * 0.11) * 0.06 + Math.sin(t * 0.9 + p.z * 0.13) * 0.045;
    const turn = b.ph === 'run' ? wrapAngle(this.at(b.s + 4, this._r || (this._r = {})).h - p.h) / 4 * b.vel : 0;
    v.x = p.x; v.z = p.z; v.h = p.h; v.y = (still ? this.deck.y - WTAXI.dY : ws + wave);
    v.vx = Math.sin(p.h) * b.vel; v.vz = Math.cos(p.h) * b.vel; v.w = turn;
    v.pitchA = still ? 0 : damp(v.pitchA || 0, -clamp(b.vel / 15, 0, 1) * 0.07 + Math.sin(t * 1.1 + p.z * 0.2) * 0.02, 3, h || 0.016);
    v.rollA = still ? 0 : damp(v.rollA || 0, clamp(turn * b.vel * 0.02, -0.08, 0.08) + Math.sin(t * 1.4 + p.x * 0.17) * 0.022, 3, h || 0.016);
    v.onGround = false; v.inWater = 1; v.slope = v.pitchA;
    v.throttle = b.ph === 'run' ? clamp(b.vel / 8, 0.15, 1) : 0; v.gas = b.ph === 'run' ? 0.25 + 0.6 * b.vel / WTAXI.cruise : 0.05; v.rpm = 800 + v.gas * 2600; v.gear = 1;
    // (everyone aboard: in their seats, or where they're going)
    for (const q of b.pax) if (q.p && !q.p.removed && !q.p.dead && !q.p.rag) this.placePax(b, q);
    if (b.pilotP && !b.pilotP.removed && b.pilotAt) { const pp = b.pilotP; this.placeAt(b, pp, WTAXI_HELM.x, WTAXI_HELM.z + 0.15, 0, false); if (b.pilotFace !== undefined) pp.h = pp.wantH = b.pilotFace; }
    // (the pilot's lines come from up at the wheel)
    const hp = b.helmPt || (b.helmPt = { id: 900 + b.k, look: b.look, removed: false, rig: { S: 1 } });
    const [hx, hz] = v.local(WTAXI_HELM.x, WTAXI_HELM.z); hp.x = hx; hp.z = hz; hp.y = v.y + WTAXI.dY - 0.4;
  },
  // a boat that's been sunk: down by the stern, slowly, and gone once nobody's looking
  sinking(b, h) {
    const v = b.v; v.deadT = (v.deadT || 0);
    v.y = WATER_Y - Math.min(3.5, v.deadT * 0.12); v.pitchA = Math.min(0.35, v.deadT * 0.02); v.vx = v.vz = 0;
    if (h) for (const q of b.pax) if (q.p && !q.p.removed && q.st !== 'swim' && q.st !== 'dive') this.dive(b, q, true);
  },
  // world position of a spot aboard (x, z in the boat's frame) at the deck's height
  local(b, lx, lz) { const v = b.v; const [x, z] = v.local(lx, lz); return { x, z, y: v.y + WTAXI.dY }; },
  // somebody held at a spot aboard (seated, or standing with hands up)
  placeAt(b, p, lx, lz, dh, sit) {
    const v = b.v, w = this.local(b, lx, lz);
    p.x = w.x; p.z = w.z; p.y = w.y; p.h = p.wantH = v.h + (dh || 0);
    if (sit) { if (!p.bench) p.bench = { s: { alive: true, sitters: 1 }, x: w.x, z: w.z, h: p.h }; p.bench.x = w.x; p.bench.z = w.z; p.bench.h = p.h; p.sitY = w.y; p.state = 'sit'; p.anim.benchW = 1; }
    else { p.fixY = w.y; if (p.bench) { p.bench = null; } p.state = 'sky'; }
  },
  // ---------- the people aboard ----------
  // pax: { p (their figure while you're near enough to see), look, dest (the landing they're for), seat, st
  // ('seat' / 'board' / 'off' / 'dive' / 'swim' / 'cower'), t, tourist, bags }
  freeSeat(b, prefer) {
    const used = new Set(b.pax.filter(q => q.seat >= 0).map(q => q.seat));
    if (this.ride && this.ride.b === b) used.add(this.ride.seat);
    const order = WTAXI_SEATS.map((s, i) => i).filter(i => !used.has(i));
    if (!order.length) return -1;
    if (prefer) order.sort((a, c) => Math.abs(WTAXI_SEATS[a].x) - Math.abs(WTAXI_SEATS[c].x) > 0 ? -1 : 1);
    return order[Math.floor(Math.random() * Math.min(order.length, prefer ? 4 : order.length))];
  },
  paxLook(kind) {
    const R = Math.random;
    if (kind === 'tourist') return { wealth: 1, hat: R() < 0.6 ? (R() < 0.5 ? 'sunhat' : 'cap') : false, backpack: R() < 0.7, glasses: R() < 0.6, phone: true, carry: null, shorts: R() < 0.6 };
    if (kind === 'bags') return { backpack: true, carry: 'bag', phone: false };
    return { carry: R() < 0.12 ? 'cup' : null };
  },
  newPax(b, from) {
    const n = this.stops.length, r = Math.random(), kind = r < 0.2 ? 'tourist' : r < 0.4 ? 'bags' : 'local';
    // (most go a stop or two; the islands are a favourite)
    let dest = (from + 1 + Math.floor(Math.random() * Math.random() * (n - 1))) % n;
    if (Math.random() < 0.25) dest = Math.random() < 0.5 ? 3 : 4;
    if (dest === from) dest = (from + 1) % n;
    return { p: null, look: fillLook(this.paxLook(kind)), dest, seat: -1, st: 'seat', t: 0, tourist: kind === 'tourist', bags: kind === 'bags', chatT: rand(8, 30) };
  },
  // how busy: more by day, a few in the evening
  busy() { const h = Time.hour; return h < 8 ? 0.4 : h < 18 ? 1 : h < 21 ? 0.7 : 0.35; },
  // a figure for someone aboard, in their seat
  embody(b, q) {
    if (q.p && !q.p.removed) return q.p;
    if (q.seat < 0) q.seat = this.freeSeat(b);
    if (q.seat < 0) return null;
    const w = this.local(b, WTAXI_SEATS[q.seat].x, WTAXI_SEATS[q.seat].z);
    const p = q.p = Peds.spawnAt(w.x, w.z, { state: 'sit', tag: 'wtaxi', noMind: true, look: q.look, h: b.v.h });
    if (!p) return null;
    p.onSlabs = false; p.curious = Math.random() < 0.5; p.timer = 1e9; p.wtaxi = b; p.y = w.y;
    q.st = q.st === 'board' || q.st === 'off' ? q.st : 'seat';
    this.placeAt(b, p, WTAXI_SEATS[q.seat].x, WTAXI_SEATS[q.seat].z, 0, true);
    return p;
  },
  unbody(q) { if (q.p && !q.p.removed) q.p.remove(); q.p = null; },
  // each physics step: where everyone aboard is (seated; stepping aboard or off; diving over the side)
  placePax(b, q) {
    const p = q.p;
    if (q.st === 'seat' || q.st === 'cower') { const s = WTAXI_SEATS[q.seat]; if (s) this.placeAt(b, p, s.x, s.z, 0, true); return; }
    if (q.st === 'board' || q.st === 'off') {
      // (a short walk along the deck between the steps and the seat, a hop across onto the stage or off it)
      const st = this.stops[q.stop], s = WTAXI_SEATS[q.seat] || { x: 0, z: -3 }, u = clamp(q.t / q.dur, 0, 1);
      const gate = { x: st.side * (WTAXI.Wd / 2 - 0.45), z: -3.4 };
      let lx, lz, y;
      const w0 = this.local(b, gate.x, gate.z);
      if (q.st === 'board') {
        if (u < 0.35) { const k = u / 0.35; lx = null; p.x = lerp(st.step.x, w0.x, k); p.z = lerp(st.step.z, w0.z, k); y = lerp(st.y, w0.y, k) + Math.sin(k * Math.PI) * 0.35; }
        else { const k = (u - 0.35) / 0.65; lx = lerp(gate.x, s.x, k); lz = lerp(gate.z, s.z, k); }
      } else {
        if (u < 0.65) { const k = u / 0.65; lx = lerp(s.x, gate.x, k); lz = lerp(s.z, gate.z, k); }
        else { const k = (u - 0.65) / 0.35; lx = null; p.x = lerp(w0.x, st.step.x, k); p.z = lerp(w0.z, st.step.z, k); y = lerp(w0.y, st.y, k) + Math.sin(k * Math.PI) * 0.35; }
      }
      if (lx !== null) { const w = this.local(b, lx, lz); p.x = w.x; p.z = w.z; y = w.y; }
      p.fixY = y; p.y = y; p.state = 'sky'; p.bench = null;
      const tx = q.st === 'board' ? (u < 0.35 ? w0.x : this.local(b, s.x, s.z).x) : (u < 0.65 ? w0.x : st.step.x), tz = q.st === 'board' ? (u < 0.35 ? w0.z : this.local(b, s.x, s.z).z) : (u < 0.65 ? w0.z : st.step.z);
      if (Math.hypot(tx - p.x, tz - p.z) > 0.05) p.wantH = Math.atan2(tx - p.x, tz - p.z);
    }
  },
  // somebody goes over the side: a jump out from the rail, a splash, and they swim for it
  dive(b, q, quick) {
    const p = q.p; if (!p || p.removed || p.dead || p.rag) return false;
    const s = WTAXI_SEATS[q.seat] || { x: 0, z: 0 }, w = this.overSide(b, s.z, s.x >= 0 ? 1 : -1);
    // (nowhere to go: they stay down)
    if (!w) { q.diveT = -1; return false; }
    this.jump(b, q, w, quick);
    if (Math.random() < 0.6) Brain.bark(p, pick(WTAXI_SAY.gun), 1.6, 'alarm');
    return true;
  },
  jump(b, q, w, quick) {
    const p = q.p;
    q.st = 'dive'; q.t = 0; q.dur = quick ? 0.55 : 0.8; q.from = { x: p.x, z: p.z, y: p.y }; q.to = { x: w.tx, z: w.tz }; q.onto = w.st; q.seat = -1;
    p.bench = null; p.state = 'sky'; p.fixY = p.y; p.handsUpT = 0;
    b.overboard = (b.overboard || 0) + 1;
  },
  // where somebody at lz along her can go over the side: into open water (their own side first), or across onto a
  // landing she's alongside ({ tx, tz, st }); null if neither
  overSide(b, lz, pref) {
    const v = b.v;
    for (const sd of [pref, -pref]) {
      const [tx, tz] = v.local(sd * (WTAXI.Wd / 2 + 2.6 + Math.random()), lz + rand(-1, 1));
      if (this.openWater(tx, tz)) return { tx, tz, st: null };
      const st = this.stops.find(q => { const S = q.stage; return tx > S.x0 + 0.4 && tx < S.x1 - 0.4 && tz > S.z0 + 0.4 && tz < S.z1 - 0.4; });
      if (st && pointFree(tx, tz, 0.35, st.y)) return { tx, tz, st };
    }
    return null;
  },
  openWater(x, z) {
    const ws = Boat.water(x, z);
    return ws > -50 && ws - Boat.floor(x, z) > 1 && pointFree(x, z, 0.5, WATER_Y) && !this.stops.some(st => { const S = st.stage; return x > S.x0 - 1.5 && x < S.x1 + 1.5 && z > S.z0 - 1.5 && z < S.z1 + 1.5; });
  },
  // the divers and swimmers (after everyone's moved: they're in the water, not aboard)
  swimmers(dt) {
    for (const b of this.boats) for (let i = b.pax.length - 1; i >= 0; i--) {
      const q = b.pax[i], p = q.p;
      if (q.st !== 'dive' && q.st !== 'swim') continue;
      if (!p || p.removed || p.dead) { b.pax.splice(i, 1); continue; }
      if (q.st === 'dive') {
        q.t += dt; const u = clamp(q.t / q.dur, 0, 1), ws = WATER_Y;
        p.x = lerp(q.from.x, q.to.x, u); p.z = lerp(q.from.z, q.to.z, u); p.y = p.fixY = lerp(q.from.y, q.onto ? q.onto.y : ws - 1.1, u) + Math.sin(u * Math.PI) * 0.9; p.state = 'sky';
        p.wantH = Math.atan2(q.to.x - q.from.x, q.to.z - q.from.z);
        if (u >= 1 && q.onto) { const st = q.onto; p.y = st.y; this.runOff(p, st, true); b.pax.splice(i, 1); continue; }
        if (u >= 1) { q.st = 'swim'; q.t = 0; FX.splash(p.x, ws, p.z, 1.4); Audio.splash(p.x, p.z, 0.9); q.home = this.nearestStop(p.x, p.z); }
        continue;
      }
      // swimming: away from the boat, for the nearest landing; gone once you're well away or not looking
      q.t += dt;
      const a = p.anim, st = this.stops[q.home], dx = st.ask.x - p.x, dz = st.ask.z - p.z, d = Math.hypot(dx, dz) || 1;
      const sp = 0.9; p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; p.h = p.wantH = Math.atan2(dx, dz);
      a.swim = 1; a.swimSp = sp; a.swimFast = 0; a.swimUnder = 0; p.keepOver = true;
      p.fixY = WATER_Y - 0.5 * p.rig.S - 0.96 * p.rig.S + Math.sin(Game.time * 0.9 + p.x * 0.05) * 0.08; p.y = p.fixY; p.state = 'sky';
      if (Math.random() < dt * 1.2 && d2(p.x, p.z, camera.position.x, camera.position.z) < 50 * 50) FX.spray(p.x + Math.sin(p.h) * 0.6, WATER_Y, p.z + Math.cos(p.h) * 0.6, 0.3);
      const far = d2(p.x, p.z, Player.x, Player.z) > 140 * 140;
      if ((q.t > 25 && (far || !Traffic.visible(p.x, p.z, 0.2))) || q.t > 90 || d < 3) { p.remove(); b.pax.splice(i, 1); }
    }
  },
  nearestStop(x, z) { let bi = 0, bd = Infinity; this.stops.forEach((st, i) => { const d = d2(st.B.x, st.B.z, x, z); if (d < bd) { bd = d; bi = i; } }); return bi; },
  // ---------- every frame ----------
  update(dt) {
    if (!this.ready) return;
    this.t += dt;
    const svc = this.service();
    for (const b of this.boats) {
      if (b.gone) { this.comeBack(b); continue; }
      if (b.trouble) { this.troubleTick(b, dt); continue; }
      const was = b.ph, at0 = b.at;
      b.arrived = false; b.departed = false;
      // (the weather turns, or it's late: running boats make for the next free landing and tie up there)
      if (!svc && b.ph === 'run' && !b.layTo) { b.layTo = true; this.retarget(b); }
      if (svc) b.layTo = false;
      this.holdOff(b, svc);
      this.giveWay(b, dt);
      this.simStep(b, dt);
      if (b.arrived) this.arrived(b);
      if (b.departed) this.departed(b, at0);
      if (was === 'dwell' && b.ph === 'laid') this.laidUp(b);
      if (b.ph === 'dwell') this.dwellTick(b, dt);
      this.near(b);
      this.wake(b, dt);
      this.lights(b);
      if (b.v && !b.v.removed && b.v.dead && !b.trouble) this.wrecked(b);
      else if (b.v && !b.v.removed && (b.v.drvDead || (b.v.drvHp !== undefined && b.v.drvHp < 60))) this.startTrouble(b, 'shot');
    }
    this.swimmers(dt);
    this.waiting(dt);
    this.rideTick(dt);
    this.deckTick(dt);
    this.repose(dt);
    this.boardsTick(dt);
  },
  // another boat tied up where this one's going (or stopped there in trouble): in service she waits off the
  // landing till it's free; laying up for the night, on to the next free landing instead
  taken(b, i) { const B = this.stops[i].B; return this.boats.some(o => o !== b && !o.gone && (o.trouble ? o.v && !o.v.removed && d2(o.v.x, o.v.z, B.x, B.z) < 15 * 15 : (o.ph === 'dwell' || o.ph === 'laid') && o.at === i)); },
  // ---------- other boats in her way ----------
  // the nearest boat in her lane ahead (yours, a taxi in trouble, anything afloat): { o, gap (water between the
  // hulls), still }, or null. (Not the one she's already going round.)
  blocked(b) {
    const v = b.v;
    if (!v || v.removed || b.ph !== 'run') return null;
    const fx = Math.sin(v.h), fz = Math.cos(v.h), reach = 20 + b.vel * b.vel / 4;
    let best = null;
    for (const o of Vehicles.list) {
      if (o === v || o.removed || !o.t.boat || Math.abs((o.y || 0) - v.y) > 3 || (b.pass && b.pass.o === o)) continue;
      // (another of the line's boats: only the one ahead of her round the loop, so two never wait on each other)
      if (o.wtaxi) { const ds = this.ahead(b.s, o.wtaxi.s); if (ds > this.path.len / 2 || (ds < 0.5 && b.k < o.wtaxi.k)) continue; }
      const dx = o.x - v.x, dz = o.z - v.z, a = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx), gap = a - WTAXI.L / 2 - o.radius;
      if (a < 0 || gap > reach || l > WTAXI.Wd / 2 + o.radius * 0.8 + 1.0) continue;
      if (!best || gap < best.gap) best = { o, gap: Math.max(0, gap), still: o.speed < 1 && !(o.wtaxi && !o.wtaxi.trouble) };
    }
    return best;
  },
  // she gives way (a toot) to anything in her lane; something that's stopped there (not another taxi in service,
  // which will move) she goes round, once she's waited a few seconds and the water round it is clear
  giveWay(b, dt) {
    const ob = this.blocked(b);
    if (ob && !b.yield && Game.time - (b.tootT || -99) > 6) { b.tootT = Game.time; this.toot(b); }
    b.yield = ob ? ob.gap : false;
    b.waitT = ob && ob.still && b.vel < 0.3 ? (b.waitT || 0) + dt : 0;
    if (ob && ob.still && b.waitT > 4 && !b.pass && (b.tryT = (b.tryT || 0) - dt) <= 0) { b.tryT = 1; this.planPass(b, ob.o); if (b.pass) b.yield = false; }
    // (round it and back on her line: done)
    if (b.pass && this.ahead(b.pass.s0, b.s) > this.ahead(b.pass.s0, b.pass.s3)) b.pass = null;
  },
  // a way round o: out to one side of it (the nearer side first), along past it, and back; every two metres of it
  // on deep water, clear of anything solid and of any other boat. Too near her landing to be back on her line in
  // time: she skips that landing
  planPass(b, o) {
    const R = this.path, p = {}, q = {};
    let sA = b.s, bd = Infinity;
    for (let k = 0; k <= 90; k++) { this.at(b.s + k, p); const d = d2(p.x, p.z, o.x, o.z); if (d < bd) { bd = d; sA = b.s + k; } }
    this.at(sA, p);
    const lo = (o.x - p.x) * Math.cos(p.h) - (o.z - p.z) * Math.sin(p.h), clr = WTAXI.Wd / 2 + o.radius + 2.5;
    const s0 = b.s, s1 = sA - o.radius - WTAXI.L / 2 - 1, s2 = sA + o.radius + WTAXI.L / 2 + 3, s3 = s2 + 24;
    if (s1 - s0 < 8) return;
    if (this.ahead(b.s, R.stopS[b.to]) < s3 - b.s + 5) { b.to = (b.to + 1) % this.stops.length; return; }
    const sides = [1, -1].map(sd => lo + sd * clr).sort((u, w) => Math.abs(u) - Math.abs(w));
    for (const tgt of sides) {
      const P = { o, s0, s1, s2, s3, tgt };
      let ok = true;
      for (let ss = s0; ss <= s3 && ok; ss += 2) {
        const off = this.offAt(P, ss); this.at(ss, q);
        const x = q.x + Math.cos(q.h) * off, z = q.z - Math.sin(q.h) * off, ws = Boat.water(x, z);
        if (ws < -50 || ws - Boat.floor(x, z) < 1.2 || !pointFree(x, z, WTAXI.Wd / 2 + 0.6, WATER_Y)) ok = false;
        for (const u of Vehicles.list) if (ok && u !== b.v && u !== o && !u.removed && u.t.boat && d2(u.x, u.z, x, z) < (u.radius + WTAXI.Wd / 2 + 1.5) ** 2) ok = false;
      }
      if (ok) { b.pass = P; return; }
    }
  },
  // how far to port of her line she is at s, going round (smooth out, along, smooth back)
  offAt(P, s) {
    const a = (x) => this.ahead(P.s0, x), u = a(s);
    if (u > a(P.s3) && u > this.path.len / 2) return 0;
    if (u < a(P.s1)) return P.tgt * smooth01(u / a(P.s1));
    if (u < a(P.s2)) return P.tgt;
    if (u < a(P.s3)) return P.tgt * (1 - smooth01((u - a(P.s2)) / (a(P.s3) - a(P.s2))));
    return 0;
  },
  holdOff(b, svc) {
    const near = b.ph === 'run' && this.ahead(b.s, this.path.stopS[b.to]) < 220 && this.taken(b, b.to);
    if (near && !svc) { this.retarget(b); b.hold = false; } else b.hold = near;
  },
  retarget(b) { let to = b.to; for (let k = 0; k < this.stops.length && this.taken(b, to); k++) to = (to + 1) % this.stops.length; b.to = to; },
  // in at a landing: the pilot calls it, the people for here get off, those waiting get on
  arrived(b) {
    const st = this.stops[b.at];
    b.board = 3.5; b.offT = 1.2;
    this.say(b, (b.ph === 'laid' ? pick(WTAXI_SAY.last) : pick(WTAXI_SAY.arrive)).replace(/\{stop\}/g, st.name));
    if (this.ride && this.ride.b === b) {
      const R = this.ride; R.calls++;
      if (b.at === R.dest && (R.left || R.dest !== R.from)) R.there = true;
      if (b.ph === 'laid') R.laid = true;
      if (R.there || R.laid) { R.offT = 1.0; }
      else HUD.toast(`${st.name}${R.dest >= 0 ? ` · your stop's ${this.stops[R.dest].name}` : ''}`);
    }
    // (out of sight: they get off and on without anybody to see it)
    if (!b.v || !this.isNear(b)) {
      b.pax = b.pax.filter(q => q.dest !== b.at || q.p);
      if (b.ph !== 'laid') for (let k = Math.round(rand(0, 3) * this.busy()); k > 0 && b.pax.length < 11; k--) b.pax.push(this.newPax(b, b.at));
    }
  },
  departed(b, from) {
    const st = this.stops[from], nx = this.stops[b.to];
    this.say(b, pick(WTAXI_SAY.depart).replace(/\{next\}/g, nx.name));
    this.toot(b);
    // (anyone still on their way aboard or off: there, or left behind)
    for (const q of b.pax) if (q.p && q.st === 'board') { q.st = 'seat'; } else if (q.p && q.st === 'off') { this.landed(b, q, st); }
    b.pax = b.pax.filter(q => q.st !== 'gone');
    if (this.ride && this.ride.b === b) { this.ride.left = true; }
    void st;
  },
  laidUp(b) { if (this.ride && this.ride.b === b) { this.ride.laid = true; this.ride.offT = 1.2; } },
  // tied up: the people for here get off one by one; then those waiting come aboard
  dwellTick(b, dt) {
    const st = this.stops[b.at], seen = b.v && this.isNear(b);
    if (!seen) return;
    b.offT -= dt; b.board -= dt;
    if (b.offT <= 0) {
      const q = b.pax.find(q => q.p && q.st === 'seat' && q.dest === b.at);
      if (q) { b.offT = rand(0.8, 1.5); q.st = 'off'; q.t = 0; q.dur = 2.4; q.stop = b.at; if (Math.random() < 0.4) Brain.bark(q.p, pick(WTAXI_SAY.alight), 1.8); }
      else b.offT = 0.6;
    }
    // (on with the people waiting here, once those getting off are clear; not in the last few seconds)
    if (b.board <= 0 && b.t > 4 && !b.pax.some(q => q.st === 'off')) {
      b.board = rand(0.7, 1.4);
      const W = this.waits[b.at];
      const w = W && W.find(w => w.p && !w.p.removed && !w.go && w.st !== 'leave');
      if (w && b.pax.length < 14) this.goAboard(b, st, w);
    }
    for (const q of b.pax) if (q.p && (q.st === 'board' || q.st === 'off')) {
      q.t += dt;
      if (q.t >= q.dur) { if (q.st === 'board') { q.st = 'seat'; this.placeAt(b, q.p, WTAXI_SEATS[q.seat].x, WTAXI_SEATS[q.seat].z, 0, true); } else this.landed(b, q, st); }
    }
    b.pax = b.pax.filter(q => q.st !== 'gone');
  },
  // off onto the landing and away
  landed(b, q, st) {
    const p = q.p; q.st = 'gone';
    if (!p || p.removed) return;
    p.x = st.step.x; p.z = st.step.z; p.y = st.y;
    this.runOff(p, st, false);
    p.wtOff = true;
  },
  // off the landing and away up the way off it (running, scared), and gone
  runOff(p, st, run) {
    p.state = 'goto'; p.bench = null; p.fixY = undefined; p.sitY = undefined; p.onSlabs = true; p.speed = rand(1.1, 1.45); p.keepOver = false; p.handsUpT = 0;
    let tg = { x: st.exit[st.exit.length - 1][0], z: st.exit[st.exit.length - 1][1], ghost: true, run, then: 'remove' };
    for (let k = st.exit.length - 2; k >= 0; k--) tg = { x: st.exit[k][0], z: st.exit[k][1], ghost: true, run, next: tg };
    p.target = tg; p.timer = 1e9; p.wtaxi = null; p.tag = 'wtaxi';
  },
  // someone waiting walks to the edge, steps across and finds a seat
  goAboard(b, st, w) {
    const seat = this.freeSeat(b); if (seat < 0) return;
    const p = w.p; w.go = true;
    const q = { p, look: p.look, dest: w.dest, seat, st: 'walkon', t: 0, dur: 2.0, stop: b.at, tourist: w.tourist, bags: w.bags, chatT: rand(8, 30), boarded: true };
    b.pax.push(q);
    p.state = 'goto'; p.bench = null; p.onSlabs = true; p.speed = rand(1.2, 1.5); p.timer = 1e9;
    p.target = { x: st.step.x, z: st.step.z, ghost: true, then: 'stand' };
    q.walkT = 0;
    if (Math.random() < 0.35) Brain.bark(p, pick(WTAXI_SAY.board).replace(/\{dest\}/g, this.stops[w.dest].name), 1.8);
  },
  // the people waiting at the landings near you: on the stage or the bench; more by day
  waits: [],
  waiting(dt) {
    const svc = this.service();
    this.stops.forEach((st, i) => {
      const W = this.waits[i] || (this.waits[i] = []), d = d2(st.ask.x, st.ask.z, Player.x, Player.z);
      for (let k = W.length - 1; k >= 0; k--) { const w = W[k]; if (!w.p || w.p.removed || w.p.dead || w.p.rag) W.splice(k, 1); }
      // (those walking over to a boat: aboard once they reach the edge, or back to waiting if she's gone)
      for (const b of this.boats) for (const q of b.pax) {
        if (q.st !== 'walkon' || q.stop !== i || !q.p) continue;
        q.walkT += dt;
        const p = q.p, ok = b.ph === 'dwell' && b.at === i && b.t > 1.2;
        if (!ok) { q.st = 'gone'; const w = W.find(w => w.p === p); if (w) { w.go = false; p.state = 'stand'; p.target = null; } continue; }
        if (d2(p.x, p.z, st.step.x, st.step.z) < 0.45 * 0.45 || q.walkT > 14) { q.st = 'board'; q.t = 0; q.dur = 2.0; const k = W.findIndex(w => w.p === p); if (k >= 0) W.splice(k, 1); }
      }
      for (const b of this.boats) b.pax = b.pax.filter(q => q.st !== 'gone');
      if (d > 140 * 140) { for (const w of W) if (w.p && !w.p.removed && !w.go) w.p.remove(); W.length = 0; return; }
      if (!svc) return;
      const want = Math.round((st.id === 'palm' || st.id === 'pelican' ? 3 : 4) * this.busy());
      if (W.length < want && (W.t = (W.t || 0) - dt) <= 0) {
        W.t = d > 60 * 60 ? 0.5 : rand(5, 14);
        const free = st.waitAt.filter(s => !W.some(w => w.spot === s));
        const benchFree = !W.some(w => w.bench);
        const useBench = benchFree && Math.random() < 0.4;
        const spot = useBench ? null : pick(free);
        if (!useBench && !spot) return;
        const r = Math.random(), kind = r < 0.22 ? 'tourist' : r < 0.42 ? 'bags' : 'local';
        const look = fillLook(this.paxLook(kind));
        let x, z, h;
        if (useBench) { const Bn = st.bench, side = (W.filter(w => w.bench).length ? -1 : 1) * 0.45; x = Bn.x + Math.cos(Bn.h) * side - Math.sin(Bn.h) * 0.06; z = Bn.z - Math.sin(Bn.h) * side - Math.cos(Bn.h) * 0.06; h = Bn.h; }
        else { x = spot.x + rand(-0.2, 0.2); z = spot.z + rand(-0.2, 0.2); h = spot.h + rand(-0.4, 0.4); }
        // (somebody arriving where you can see: they walk on from the land side)
        const seen = d < 70 * 70 && MetroRun.seen(x, z);
        const e = st.exit[1] || st.exit[0];
        const p = Peds.spawnAt(seen ? e[0] : x, seen ? e[1] : z, { state: seen ? 'goto' : useBench ? 'sit' : 'stand', tag: 'wtaxi', noMind: true, look, h });
        if (!p) return;
        p.onSlabs = true; p.timer = 1e9; p.standH = h; p.y = st.y;
        if (seen) { p.speed = rand(1.1, 1.4); p.target = { x, z, ghost: true, then: useBench ? 'stand' : 'stand' }; }
        if (useBench && !seen) { p.bench = { s: { alive: true, sitters: 1 }, x, z, h }; p.anim.benchW = 1; p.sitY = st.y; }
        const dest = (i + 1 + Math.floor(Math.random() * (this.stops.length - 1))) % this.stops.length;
        W.push({ p, spot, bench: useBench, dest, tourist: kind === 'tourist', bags: kind === 'bags', go: false });
      }
      // (the tourists take pictures of the water; now and then somebody says something)
      for (const w of W) if (w.p && w.tourist && !w.go && w.p.state === 'stand') { w.p.anim.film = 1; }
    });
  },
  // ---------- near you: the people aboard, the look of it ----------
  isNear(b) { return !!b.v && d2(b.v.x, b.v.z, Player.x, Player.z) < WTAXI.near * WTAXI.near; },
  near(b) {
    if (!b.v || b.v.removed) return;
    // (somebody aboard hurt: trouble; the bodies and the knocked-down are the physics' now, not passengers)
    for (const q of b.pax) if (q.p && !q.p.removed && (q.p.dead || q.p.rag || q.p.hp < q.p.maxHp) && q.st !== 'swim' && q.st !== 'dive') { this.startTrouble(b, 'shot'); break; }
    b.pax = b.pax.filter(q => !(q.p && (q.p.removed || q.p.dead || q.p.rag)));
    if (b.trouble) return;
    const d = d2(b.v.x, b.v.z, Player.x, Player.z), mine = this.ride && this.ride.b === b;
    // (a load of people aboard while you're near enough to see them; nobody there when you're not)
    if (d < WTAXI.near * WTAXI.near || mine) {
      if (!b.filled && b.ph !== 'laid') { b.filled = true; if (!b.pax.length) for (let k = Math.round(rand(1, 6) * this.busy()); k > 0; k--) b.pax.push(this.newPax(b, b.at >= 0 ? b.at : (b.to + this.stops.length - 1) % this.stops.length)); }
      for (const q of b.pax) if (!q.p && (q.st === 'seat' || q.st === 'cower')) this.embody(b, q);
    } else if (d > WTAXI.far * WTAXI.far) {
      b.filled = false;
      for (const q of b.pax) if (q.st === 'seat') this.unbody(q);
      b.pax = b.pax.filter(q => q.p || q.st === 'seat');
    }
    // (laid up for the night: everybody off)
    if (b.ph === 'laid') for (const q of b.pax) if (q.st === 'seat' && q.p && b.at >= 0) { q.st = 'off'; q.t = 0; q.dur = 2.4; q.stop = b.at; }
    if (b.ph === 'laid') for (const q of b.pax) if (q.st === 'off') { q.t += 1 / 30; if (q.t >= q.dur) this.landed(b, q, this.stops[b.at]); }
    if (b.ph === 'laid') b.pax = b.pax.filter(q => q.st !== 'gone' && (q.p || q.st !== 'seat'));
    // (and bags on the stern deck, if somebody's travelling with some)
    if (b.v.wtLug) b.v.wtLug.visible = b.pax.some(q => q.bags && q.st === 'seat');
    // (the tourists film, people chat now and then)
    for (const q of b.pax) if (q.p && q.st === 'seat') {
      if (q.tourist) q.p.anim.film = 1;
      if ((q.chatT -= 1 / 30) <= 0 && d < 40 * 40) { q.chatT = rand(14, 40); Brain.bark(q.p, pick(q.tourist ? WTAXI_SAY.tourist : WTAXI_SAY.ride), 2.2); }
    }
  },
  // (the people aboard a boat seen from further off than the people's own posing keeps up with: posed again where
  // they are now, so they don't lag behind a moving boat)
  repose(dt) {
    const cx = camera.position.x, cz = camera.position.z;
    for (const b of this.boats) {
      if (!b.v || b.v.removed || b.vel < 0.3) continue;
      for (const q of b.pax) {
        const p = q.p; if (!p || p.removed || p.rag || p.slot < 0 || q.st === 'swim' || q.st === 'dive') continue;
        if (d2(p.x, p.z, cx, cz) < 22 * 22) continue;
        p.rig.fk(p.anim.p, rootMatrix(p.rig.root, p.x, p.y, p.z, p.h, p.rig.S));
        handCurl(p.rig, p.anim, dt); Humans.write(p.slot, p.rig);
      }
    }
  },
  // the wake: white water off the stern, spray from the bow at speed (only where you can see it)
  wake(b, dt) {
    const v = b.v; if (!v || v.removed || b.vel < 2 || d2(v.x, v.z, camera.position.x, camera.position.z) > 260 * 260) return;
    const T = v.t, k = Math.min(1, b.vel / 13), bx = -Math.sin(v.h), bz = -Math.cos(v.h), n = Math.random() < dt * 30 ? 1 + (k * 3 | 0) : 0;
    for (let i = 0; i < n; i++) { const [sx, sz] = v.local(rand(-0.5, 0.5), -T.L / 2 - 0.3); const up = rand(0.8, 2.2) * (0.4 + k), back = rand(1.5, 3.5) * k; FX.smokeSys.emit(sx, WATER_Y + 0.1, sz, bx * back + rand(-0.5, 0.5), up, bz * back + rand(-0.5, 0.5), rand(0.45, 0.8), 0.07, 0.32, 0.95, 0.97, 1, 0.55, 1, 9); }
    if (Math.random() < 4 * dt) { const [fx2, fz2] = v.local(rand(-1, 1), -T.L / 2 - rand(1, 5)); FX.smokeSys.emit(fx2, WATER_Y + 0.03, fz2, 0, 0.05, 0, rand(1.4, 2.4), 0.3, 0.9, 0.96, 0.98, 1, 0.35, 1, 0); }
    if (b.vel > 8 && Math.random() < 2 * dt) { const [sx, sz] = v.local((Math.random() < 0.5 ? -1 : 1) * T.Wd / 2, T.L * 0.25); FX.spray(sx, WATER_Y, sz, 0.5); }
    // (and the bow wave either side, peeling off along the hull)
    if (Math.random() < dt * 12 * k) for (const sd of [-1, 1]) { const [sx, sz] = v.local(sd * (T.Wd / 2 + 0.2), T.L * 0.3); FX.smokeSys.emit(sx, WATER_Y + 0.05, sz, -Math.cos(v.h) * sd * 0.8 + bx * 0.6, 0.15, Math.sin(v.h) * sd * 0.8 + bz * 0.6, rand(0.6, 1.1), 0.2, 0.7, 0.96, 0.98, 1, 0.45, 1, 0); }
  },
  // after dark: the lamps under the canopy
  lights(b) {
    const v = b.v; if (!v || v.removed || !v.wtGlow) return;
    const dark = typeof World !== 'undefined' ? World.lampOn || 0 : 0, on = dark > 0.3 && b.ph !== 'laid' && !v.dead && !b.trouble;
    if (b.lit !== on) { b.lit = on; v.wtGlow.material.color.setHex(on ? 0xffd9a0 : 0x000000); v.setLightGroup && v.setLightGroup('cabin', on ? 2.4 : 0.25, on ? 2.0 : 0.22, on ? 1.4 : 0.16); }
  },
  // the pilot's toot pulling out (a low two-note horn, near enough to hear)
  toot(b) {
    if (typeof Audio === 'undefined' || !Audio.ready || !b.v) return;
    const d = Math.hypot(b.v.x - camera.position.x, b.v.z - camera.position.z); if (d > 220) return;
    const vol = 0.16 * Math.pow(1 - d / 220, 1.5), t = Audio.ctx.currentTime;
    Audio.tone(t, 196, 0.5, vol, 'sawtooth', null, 0.04); Audio.tone(t, 247, 0.5, vol * 0.7, 'sawtooth', null, 0.04);
    Audio.tone(t + 0.65, 196, 0.35, vol, 'sawtooth', null, 0.04);
  },
  say(b, line) {
    if (!line) return;
    const hp = b.helmPt; if (!hp || hp.x === undefined) return;
    if (this.ride && this.ride.b === b) HUD.say(`${b.pilot}, the pilot`, line, 4.5);
    else Brain.bark(hp, line, 2.6);
  },
  // ---------- the boards: when the next boat's due ----------
  // (worked out by running a copy of each boat on until it's tied up here)
  eta(i) {
    const C = this.etaC.get(i);
    if (C && Game.time - C.at < 1) return C.t === null ? null : Math.max(0, C.t - (Game.time - C.at));
    let best = Infinity;
    if (this.hours()) for (const b of this.boats) {
      if (b.gone || b.trouble) continue;
      const c = { s: b.s, vel: b.vel, ph: b.ph, at: b.at, to: b.to, t: b.t };
      for (let tt = 0; tt < best && tt < 2400; tt += 0.5) {
        if (c.ph === 'dwell' && c.at === i && c.t > 2) { best = tt; break; }
        this.simStep(c, 0.5, true);
      }
    }
    this.etaC.set(i, { at: Game.time, t: best < Infinity ? best : null });
    return best < Infinity ? best : null;
  },
  boatAt(i) { return this.boats.find(b => !b.gone && !b.trouble && b.ph === 'dwell' && b.at === i && b.t > 2 && b.v && !b.v.removed && !b.v.dead) || null; },
  fmtWait(t) { if (t < 20) return 'coming in now'; const m = Math.floor(t / 60), s = Math.floor(t % 60); return `in ${m}:${String(s).padStart(2, '0')}`; },
  boardsTick(dt) {
    if ((this.bT = (this.bT || 0) - dt) > 0) return;
    this.bT = 1.0;
    for (const st of this.stops) {
      if (!st.boardTex || d2(st.ask.x, st.ask.z, camera.position.x, camera.position.z) > 70 * 70) continue;
      const b = this.boatAt(st.i), e = b ? 0 : this.eta(st.i), line = !this.hours() ? 'NO BOATS NOW · FIRST BOAT 7:00 AM' : this.rough() ? 'NO BOATS IN THIS WEATHER' : b ? `NOW BOARDING: THE ${b.name.toUpperCase()}` : e !== null ? `NEXT BOAT ${this.fmtWait(e).toUpperCase()}` : 'NO BOATS NOW';
      if (st.boardLine !== line) { st.boardLine = line; this.drawBoard(st); }
    }
  },
  // ---------- at a landing ----------
  atStop() {
    const P = Player;
    if (!this.ready || this.ride || P.vehicle || P.state !== 'foot' || Acts.cur) return null;
    for (const st of this.stops) {
      const Sg = st.stage;
      if (P.x > Sg.x0 - 0.3 && P.x < Sg.x1 + 0.3 && P.z > Sg.z0 - 0.3 && P.z < Sg.z1 + 0.3 && Math.abs(P.y - st.y) < 1.2) return st;
      if (Math.hypot(P.x - st.board.x, P.z - st.board.z) < 2.2) return st;
    }
    return null;
  },
  promptE(key) {
    const jk = this.helmPrompt(key); if (jk) return jk;
    const st = this.atStop(); if (!st) return null;
    const nm = `${WTAXI.line} Water Taxi`;
    if (!this.hours()) return `${nm} · ${st.name}: no boats now. The first boat's at 7 in the morning`;
    if (this.rough()) return `${nm} · ${st.name}: the boats are tied up till the weather clears`;
    const b = this.boatAt(st.i);
    if (b) return `${key('E')} Board the ${b.name}: ${nm} · ${this.hasPass() ? 'day pass' : `${fmtMoney(WTAXI.fare)} a ride, ${fmtMoney(WTAXI.pass)} for the day`}`;
    const e = this.eta(st.i);
    return e === null ? `${nm} · ${st.name}: no boats due` : `${nm} · ${st.name}: next boat ${this.fmtWait(e)} &nbsp; ${key('E')} Wait for it`;
  },
  interact() {
    if (this.helmInteract()) return true;
    const st = this.atStop(); if (!st) return false;
    if (!this.hours()) { HUD.toast('No boats now: the first one\'s at 7 in the morning'); return true; }
    if (this.rough()) { HUD.toast('The water taxis are tied up till the weather clears'); return true; }
    if (Police.heatLevel > 0) { HUD.toast('Not with the police after you'); return true; }
    const b = this.boatAt(st.i);
    if (!b) { this.waitFor(st); return true; }
    this.menu(b, st);
    return true;
  },
  // where to: each landing on round the loop, or the whole loop; a ride or the day pass
  menu(b, st) {
    const n = this.stops.length;
    b.t = Math.max(b.t, 12);
    HUD.openShop('custom', {
      title: `${WTAXI.name}: the ${b.name}`,
      sub: () => `${this.hasPass() ? 'Your day pass is good till the last boat' : `${fmtMoney(WTAXI.fare)} a ride, any stop · ${fmtMoney(WTAXI.pass)} for a day pass`} · boats 7 am to 11 pm`,
      items: () => {
        const pass = this.hasPass(), out = [];
        for (let k = 1; k < n; k++) {
          const i = (st.i + k) % n, mins = Math.max(1, Math.round(this.legTimeC(st.i, i) / 60));
          out.push({ id: 'wt' + i, name: this.stops[i].name, desc: `${k === 1 ? 'The next stop' : `${k} stops`} · about ${mins} min · for ${this.stops[i].near}`, price: pass ? 0 : WTAXI.fare, btnText: pass ? 'Day pass' : undefined, custom: () => this.board(b, st, i) });
        }
        out.push({ id: 'wtloop', name: 'Ride the loop', desc: `All the way round the bay and back here, about ${Math.round(this.loopT / 60)} min`, price: pass ? 0 : WTAXI.fare, btnText: pass ? 'Day pass' : undefined, custom: () => this.board(b, st, st.i) });
        if (!pass) out.push({ id: 'wtpass', name: 'Day pass', desc: 'Ride all day, any stop, as often as you like, till the last boat tonight', price: WTAXI.pass, keepOpen: true, custom: () => { const S = this.S(); S.passDay = Save.d.day || 0; S.spent += WTAXI.pass; Save.write(); HUD.toast('Day pass: ride the Blue Heron all day'); } });
        return out;
      },
    });
  },
  // the time from one landing to another (running the copy round: tied up at the first, till tied up at the other)
  legTime(i, j) {
    const c = { s: this.path.stopS[i], vel: 0, ph: 'dwell', at: i, to: (i + 1) % this.stops.length, t: 0.01 };
    let t = 0; for (; t < 3000; t += 0.5) { this.simStep(c, 0.5, true); if (c.ph === 'dwell' && c.at === j && t > 1) break; }
    return t;
  },
  // nothing in: a dip to black and the next boat's pulling in (the clock moves on by the wait)
  waitFor(st) {
    const P = Player;
    Acts.start({ name: WTAXI.name, smooth: true, cutIn: true, steps: [{ label: 'Waiting for the boat', dur: 0.4, x: P.x, z: P.z, h: P.h, y: P.y, enter: () => this.fastForward(() => !!this.boatAt(st.i), 2400) }] });
  },
  // run the whole line on (every boat) until done() says so, the clock with it
  fastForward(done, max) {
    let t = 0;
    for (const b of this.boats) { b.yield = false; b.pass = null; b.waitT = 0; }
    for (const b of this.boats) for (const q of b.pax) if (q.st === 'seat' && !(this.ride && this.ride.b === b)) this.unbody(q);
    while (t < max && !done()) {
      for (const b of this.boats) {
        if (b.gone || b.trouble) continue;
        b.arrived = false; b.departed = false;
        if (!this.service() && b.ph === 'run' && !b.layTo) { b.layTo = true; this.retarget(b); }
        this.holdOff(b, this.service());
        this.simStep(b, 0.25);
        if (b.arrived) {
          // (those for here off, a few more on; out of sight, all of it)
          for (const q of b.pax) if (q.dest === b.at) this.unbody(q);
          b.pax = b.pax.filter(q => q.dest !== b.at);
          if (b.ph !== 'laid') for (let k = Math.round(rand(0, 2.4) * this.busy()); k > 0 && b.pax.length < 10; k--) b.pax.push(this.newPax(b, b.at));
          if (this.ride && this.ride.b === b) this.arrived(b);
        }
        if (b.departed && this.ride && this.ride.b === b) this.ride.left = true;
      }
      t += 0.25;
      Time.addHours(0.25 / 60);
    }
    for (const b of this.boats) { b.filled = false; b.board = 2; b.offT = 1; if (this.ride && this.ride.b === b) for (const q of b.pax) if (q.p && q.st !== 'seat') { q.st = 'seat'; } }
    this.etaC.clear();
    return t;
  },
  // ---------- riding ----------
  // aboard: a seat on the landing's side, the screen dipping while you step across; the camera's yours
  board(b, st, dest) {
    if (b.ph !== 'dwell' || b.at !== st.i || !b.v || b.v.removed) { HUD.toast('She\'s pulled out: you missed her'); return; }
    const seat = this.freeSeat(b, true);
    if (seat < 0) { HUD.toast(`The ${b.name}'s full: the next one, then`); return; }
    const S = this.S(); S.rides++; if (!this.hasPass()) S.spent += WTAXI.fare; Save.write();
    b.t = Math.max(b.t, 8);
    const R = this.ride = { b, from: st.i, dest, seat, left: false, there: false, laid: false, t0: Game.time, calls: 0, offT: -1, lastH: b.v.h };
    const w = this.local(b, WTAXI_SEATS[seat].x, WTAXI_SEATS[seat].z);
    const ok = Acts.start({ name: WTAXI.name, cutIn: true, steps: [{
      label: 'Riding', dur: 1e9, x: w.x, z: w.z, h: b.v.h, y: w.y, cam: b.v.h + Math.PI + 0.5, pitch: 0.16, view: { dist: 4.4, ty: 1.2, side: 0.3 },
      enter: () => { R.lastH = b.v.h; this.seatPlayer(); },
      drive: (an) => { this.seatPlayer(); an.over = POSES.bench; an.overW = 1; return 0; },
      noSkip: () => Game.time - R.t0 < 1.4 || !!R.gun,
      prompt: (key) => this.ridePrompt(key),
    }], done: (skipped) => this.rideDone(skipped), cancel: () => this.rideCancel() });
    if (!ok) { this.ride = null; S.rides--; if (!this.hasPass()) { S.spent -= WTAXI.fare; Game.addCash(WTAXI.fare); } return; }
    HUD.toast(dest === st.i ? `Aboard the ${b.name}: round the bay and back` : `Aboard the ${b.name} for ${this.stops[dest].name}`);
    HUD.hint('wtaxi', 'On the water taxi: look about as you like. E skips ahead to your stop, or gets you off wherever she\'s tied up.');
  },
  // where you sit, every frame: in your seat aboard, the camera turning as the boat does
  seatPlayer() {
    const R = this.ride; if (!R) return;
    const b = R.b, v = b.v; if (!v || v.removed) return;
    const s = WTAXI_SEATS[R.seat], w = this.local(b, s.x, s.z), P = Player;
    P.x = w.x; P.z = w.z; P.y = w.y; P.h = v.h; P.vx = P.vz = P.vy = 0;
    CameraRig.yaw += wrapAngle(v.h - R.lastH); R.lastH = v.h;
  },
  ridePrompt(key) {
    const R = this.ride; if (!R) return null;
    const b = R.b, here = b.ph === 'dwell' ? this.stops[b.at] : null, dest = this.stops[R.dest];
    if (R.gun) return `You've pulled a gun on the ${b.name}`;
    if (here && (R.left || b.at !== R.from)) return `${here.name} &nbsp; ${key('E')} Get off here${R.dest !== b.at ? ` &nbsp; (your stop's ${dest.name})` : ''}`;
    if (here) return `The ${b.name} at ${here.name}, about to go &nbsp; ${key('E')} Get off`;
    const nx = this.stops[b.to];
    return `${WTAXI.line} · the ${b.name} · next stop ${nx.name} &nbsp; ${key('E')} Skip to ${R.dest === R.from && !R.left ? `${dest.name} (the whole loop)` : dest.name}`;
  },
  // each frame: getting off where you're going; the gun coming out
  rideTick(dt) {
    const R = this.ride; if (!R) return;
    const b = R.b;
    // (the ride's been ended from outside it: knocked out, a teleport)
    if (!Acts.cur && Game.time - R.t0 > 0.1) { this.ride = null; return; }
    if (!b.v || b.v.removed || b.gone) { if (Acts.cur) Acts.abort(); this.ride = null; return; }
    if ((R.there || R.laid) && R.offT >= 0 && (R.offT -= dt) <= 0 && Acts.cur && !R.gun) { R.offT = -1; R.auto = true; Acts.skip(); }
    // (a gun out: the number keys, or the weapon wheel)
    const S = Input.state;
    if (!R.gun && Acts.cur && Game.time - R.t0 > 1 && (S.weaponSlot >= 0 || S.wheelHeld)) {
      const k = this.gunFor(S.weaponSlot);
      if (k) { R.gun = k; this.startTrouble(b, 'gun'); }
      else if (!R.noGunT || Game.time - R.noGunT > 5) { R.noGunT = Game.time; HUD.toast('You\'ve no gun to pull'); }
    }
  },
  // the gun you'd pull: the one on that number, or the best you have
  gunFor(slot) {
    const owned = (k) => Arsenal.owned(k) && WEAPONS[k] && WEAPONS[k].range && !WEAPONS[k].throw && k !== 'fists';
    if (slot >= 0) { const k = Object.keys(WEAPONS).find(k => WEAPONS[k].slot === slot + 1 && owned(k)); if (k) return k; }
    if (Acts.prevGun && owned(Acts.prevGun)) return Acts.prevGun;
    return (typeof GUN_ORDER !== 'undefined' ? GUN_ORDER : Object.keys(WEAPONS)).find(k => owned(k)) || null;
  },
  // the ride's over: at your stop, off where she's tied up, skipped ahead to it (E under way), or the boat laid up
  rideDone(skipped) {
    const R = this.ride; if (!R) return;
    const b = R.b;
    if (R.gun) { this.ride = null; this.standUp(b, R.gun); return; }
    const here = b.ph === 'dwell' || b.ph === 'laid' ? b.at : -1;
    let off = here;
    if (skipped && !R.auto && here < 0) {
      // (E under way: on to your stop, the clock moving on with it; or as far as she goes tonight)
      this.fastForward(() => (b.ph === 'dwell' || b.ph === 'laid') && b.at === R.dest && (R.left || R.dest !== R.from) || b.ph === 'laid', 3000);
      off = b.at;
      if (b.at === R.dest) R.there = true;
    }
    this.ride = null;
    if (off < 0) off = this.nearestStop(Player.x, Player.z);
    this.stepOff(this.stops[off], b);
    const st = this.stops[off];
    HUD.toast(b.ph === 'laid' && off !== R.dest ? `${st.name}: that's as far as the ${b.name} goes tonight` : `${st.name}. ${pick(['Mind the step.', 'Thanks for riding the Blue Heron.', 'Watch your footing on the way off.'])}`);
    if (typeof Feed !== 'undefined' && Feed.post && this.S().rides === 1) Feed.post({ mine: true, text: 'Took the water taxi across the bay ⛴ way better than the traffic', likes: 120 });
  },
  rideCancel() {
    const R = this.ride; this.ride = null;
    if (!R) return;
    // (pulled out of it: back onto the nearest landing rather than into the water)
    const st = this.stops[this.nearestStop(Player.x, Player.z)];
    if (d2(Player.x, Player.z, st.ask.x, st.ask.z) < 60 * 60 && !R.gun) this.stepOff(st, R.b);
  },
  // off onto the landing, facing the land
  stepOff(st, b) {
    const x = st.step.x, z = st.step.z, ex = st.exit[1] || st.exit[0], h = Math.atan2(ex[0] - x, ex[1] - z);
    Player.place(x, z, h, st.y + 0.05);
    CameraRig.yaw = h + Math.PI; CameraRig.pitch = 0.2;
    void b;
  },
  // ---------- trouble ----------
  // a gun pulled aboard (or the pilot hurt): the people panic (over the side, or down in their seats), the pilot
  // throttles back, puts his hands up, calls it in, and goes over the side too; the boat's out of service, and yours
  startTrouble(b, why) {
    if (b.trouble || b.gone) return;
    const v = b.v; if (!v || v.removed) return;
    b.trouble = { why, t: 0, called: false, bailed: false, said: 0 };
    b.ph = 'trouble'; b.pilotFace = undefined;
    // (the pilot: out of the seat, a figure of his own, hands up; unless he's already been shot)
    if (!v.drvDead) {
      v.hideDriver = true;
      const w = this.local(b, WTAXI_HELM.x, WTAXI_HELM.z + 0.15), p = Peds.spawnAt(w.x, w.z, { state: 'sky', tag: 'wtaxi', noMind: true, look: b.look, h: v.h + Math.PI });
      if (p) { b.pilotP = p; b.pilotAt = true; b.pilotSit = false; p.fixY = p.y = w.y; p.maxHp = p.hp = 80; p.timer = 1e9; p.wtaxi = b; }
    } else b.trouble.bailed = true;
    // (everybody aboard: the first and about half the rest go over the side in turn, the others get down)
    let first = true;
    for (const q of b.pax) {
      if (!q.p || q.p.removed) continue;
      if (q.st === 'walkon') { q.st = 'gone'; continue; }
      if (q.st === 'board' || q.st === 'off') { q.st = 'seat'; if (q.seat < 0) q.seat = this.freeSeat(b); }
      if (q.st !== 'seat' || q.seat < 0) continue;
      q.st = 'cower'; q.diveT = first ? rand(0.3, 0.9) : Math.random() < 0.45 ? rand(0.6, 2.6) : -1; first = false;
    }
    b.pax = b.pax.filter(q => q.st !== 'gone');
    if (why === 'gun') HUD.toast(`You've pulled a gun on the ${b.name}`);
    Audio.gasp && b.v && Audio.gasp(v.x, v.z, 1);
  },
  troubleTick(b, dt) {
    const T = b.trouble, v = b.v;
    if (!v || v.removed) { b.gone = true; b.goneAt = Game.time; return; }
    T.t += dt;
    // (she slows to a stop, hard, wherever she is)
    if (b.vel > 0) { b.vel = Math.max(0, b.vel - 4.5 * dt); const d = b.vel * dt; b.s = (b.s + d) % this.path.len; }
    const pp = b.pilotP, pilot = pp && !pp.removed && !pp.dead && !pp.rag && b.pilotAt ? pp : null;
    // the people: the scared ones over the side in turn; the rest down in their seats, hands up
    for (const q of b.pax) {
      if (q.st !== 'cower' || !q.p || q.p.removed) continue;
      if (q.diveT >= 0 && T.t > q.diveT) this.dive(b, q);
      else { q.p.handsUpT = 1; q.p.crouched = false; q.p.anim.cower = 1; if (!q.yelled && Math.random() < dt * 1.5) { q.yelled = true; Brain.bark(q.p, pick(WTAXI_SAY.gun), 1.6, 'alarm'); } }
    }
    if (pilot) {
      pilot.handsUpT = 1;
      const P = Player;
      b.pilotFace = Math.atan2(P.x - pilot.x, P.z - pilot.z);
      if (T.said === 0 && T.t > 0.4) { T.said = 1; Brain.bark(pilot, pick(WTAXI_SAY.hands), 2.4, 'alarm'); }
      // (on the radio to the police: a star; two if you've hurt him or he's been shot at)
      if (!T.called && T.t > 2.2) {
        T.called = true;
        const where = this.stops[this.nearestStop(v.x, v.z)].name, line = pick(WTAXI_SAY.radio).replace(/\{boat\}/g, b.name).replace(/\{where\}/g, where);
        HUD.say(`${b.pilot}, on the radio`, line, 5);
        Police.report('taxiGun', v.x, v.z, T.why === 'gun' ? 1.4 : 2.2, T.why === 'gun' ? 1 : 2);
      }
      if (pilot.hp < pilot.maxHp && !T.hurt) { T.hurt = true; Brain.bark(pilot, pick(WTAXI_SAY.hit), 1.6, 'angry'); if (T.why === 'gun') Police.report('taxiGun', v.x, v.z, 0.8, 2); }
      // (and over the side himself)
      if (T.t > 4.6 && !T.bailed) this.pilotBails(b);
    } else if (pp && !pp.removed && (pp.dead || pp.rag) && !T.bailed) { T.bailed = true; b.pilotAt = false; if (!T.called) { T.called = true; Police.report('taxiGun', v.x, v.z, 2.2, 2); } }
    else if (!pp && !T.called && T.t > 1.5) { T.called = true; Police.report('taxiGun', v.x, v.z, 2.2, 2); }
    // (you on your feet aboard with it, once she's stopped)
    const R = this.ride;
    if (R && R.b === b && R.gun && b.vel <= 0 && T.t > 1 && Acts.cur) Acts.finish(false);
    if (this.deck && this.deck.b === b) this.deck.stillT = (this.deck.stillT || 0) + dt;
    // (nobody aboard and you nowhere near: she drifts out of service, gone in the morning)
    if (!this.deck && !(this.ride && this.ride.b === b) && T.t > 20 && d2(v.x, v.z, Player.x, Player.z) > 300 * 300 && !Traffic.visible(v.x, v.z, 0.2)) {
      for (const q of b.pax) this.unbody(q);
      b.pax = []; if (b.pilotP && !b.pilotP.removed && b.pilotAt) b.pilotP.remove(); b.pilotP = null;
      v.remove(); b.v = null; b.gone = true; b.goneAt = Game.time;
    }
  },
  pilotBails(b) {
    const T = b.trouble, p = b.pilotP; T.bailed = true;
    if (!p || p.removed || p.dead) return;
    Brain.bark(p, pick(WTAXI_SAY.bail), 2.2, 'alarm');
    b.pilotAt = false;
    const q = { p, look: b.look, dest: -1, seat: -1, st: 'cower' };
    b.pax.push(q);
    let w = this.overSide(b, WTAXI_HELM.z, -1);
    if (!w) { const [tx, tz] = b.v.local(-(WTAXI.Wd / 2 + 3.2), WTAXI_HELM.z - 1); w = { tx, tz, st: null }; }
    this.jump(b, q, w, false);
  },
  // the gun out while you're sitting there: once she's stopped, you're on your feet aboard with it
  standUp(b, gun) {
    const v = b.v; if (!v || v.removed) return;
    this.makeDeck(b);
    const [x, z] = v.local(0, -0.6);
    Player.place(x, z, v.h, this.deck.y);
    const k = gun || this.gunFor(-1);
    if (k && Arsenal.owned(k)) Arsenal.select(k);
    CameraRig.yaw = v.h + Math.PI; CameraRig.pitch = 0.18;
  },
  // a floor to stand on aboard while she's stopped (the deck, at its height, a rail of posts round the gunwale)
  makeDeck(b) {
    if (this.deck) this.clearDeck();
    // (east of the jetty the game's floor is the quay's, over the water: she sits up to it there)
    const v = b.v, L2 = WTAXI.L / 2 - 0.35, Wh = WTAXI.Wd / 2 - 0.2, y = Math.max(WATER_Y + WTAXI.dY + 0.02, groundHeight(v.x, v.z) + 0.01);
    b.vel = 0;
    const corners = [[Wh, L2 * 0.7], [-Wh, L2 * 0.7], [Wh, -L2], [-Wh, -L2], [0, L2 + 0.2]].map(([lx, lz]) => v.local(lx, lz));
    const xs = corners.map(c => c[0]), zs = corners.map(c => c[1]);
    const slab = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y, wtaxi: true, deck: true };
    City.slabs.push(slab);
    const posts = [];
    const post = (lx, lz, r, top) => { const [x, z] = v.local(lx, lz); const c = { x, z, r, h: y + top, kind: 'solid', ref: null, isBox: false }; City.circles.push(c); Grid.add(c, x - r, z - r, x + r, z + r); posts.push(c); };
    // (round the gunwale, waist high; the benches and the wheel too)
    const n = 26;
    for (let k = 0; k < n; k++) {
      const a = k / n * TAU, lz = Math.sin(a) * (WTAXI.L / 2 - 0.25), half = lz > WTAXI.L * 0.2 ? (WTAXI.Wd / 2) * Math.max(0.15, 1 - (lz - WTAXI.L * 0.2) / (WTAXI.L * 0.32)) : WTAXI.Wd / 2;
      post(Math.cos(a) >= 0 ? half - 0.05 : -half + 0.05, lz, 0.22, 0.95);
    }
    for (const z of [1.15, 0.0, -1.15, -2.3]) for (const x of [0.85, -0.85]) post(x, z - 0.05, 0.45, 0.5);
    post(-0.62, 3.0, 0.5, 1.0);
    this.deck = { b, slab, posts, y, stillT: 0 };
    v.y = y - WTAXI.dY;
  },
  clearDeck() {
    const D = this.deck; if (!D) return;
    this.deck = null;
    const i = City.slabs.indexOf(D.slab); if (i >= 0) City.slabs.splice(i, 1);
    for (const c of D.posts) c.dead = true;
    City.circles = City.circles.filter(c => !D.posts.includes(c));
  },
  // on your feet aboard: off the deck (or too far from her) and it's gone
  deckTick(dt) {
    const D = this.deck; if (!D) return;
    const v = D.b.v, P = Player;
    if (!v || v.removed || P.vehicle || P.state === 'swim' || d2(P.x, P.z, v.x, v.z) > 9 * 9 || P.y < D.y - 0.6) { this.clearDeck(); return; }
    void dt;
  },
  // at the wheel of a boat that's in trouble: E takes it (the pilot, if he's still there, goes over the side)
  helmBoat() {
    const P = Player;
    if (P.vehicle || (P.state !== 'foot' && P.state !== 'swim') || Acts.cur || this.ride) return null;
    for (const b of this.boats) {
      if (!b.trouble || !b.v || b.v.removed || b.v.dead) continue;
      const [hx, hz] = b.v.local(WTAXI_HELM.x, WTAXI_HELM.z);
      if (d2(P.x, P.z, hx, hz) < 2.4 * 2.4 && Math.abs(P.y - (b.v.y + WTAXI.dY)) < 1.5) return b;
      // (or from the water, swimming alongside, or a landing she's tied up at)
      if (d2(P.x, P.z, b.v.x, b.v.z) < 5.5 * 5.5 && (P.state === 'swim' || Math.abs(P.y - (b.v.y + WTAXI.dY)) < 1.5)) return b;
    }
    return null;
  },
  helmPrompt(key) { const b = this.helmBoat(); return b ? `${key('E')} Take the wheel of the ${b.name}` : null; },
  helmInteract() {
    const b = this.helmBoat(); if (!b) return false;
    this.takeWheel(b);
    return true;
  },
  // yours: off the line, a boat like any other
  takeWheel(b) {
    const v = b.v, T = b.trouble;
    if (b.pilotP && !b.pilotP.removed && b.pilotAt && !T.bailed) this.pilotBails(b);
    for (const q of b.pax) if (q.p && (q.st === 'cower' || q.st === 'seat')) this.dive(b, q, true);
    this.clearDeck();
    delete v.step;
    v.remote = null; v.staffCar = false; v.missionCar = false; v.locked = false; v.driver = null; v.hideDriver = false; v.drvDead = false; v.wtaxi = null;
    if (v.drv) { Humans.release(v.drv.slot); v.drv = null; }
    v.vx = v.vz = 0; v.y = WATER_Y;
    Game.enterVehicle(v);
    if (!T.called) { T.called = true; Police.report('taxiGun', v.x, v.z, 2.2, 2); }
    else Police.report('taxiGun', v.x, v.z, 0.6, 2);
    this.S().jacked++; Save.write();
    HUD.toast(`The ${b.name}'s yours. The Blue Heron line's a boat short till the morning`);
    b.v = null; b.gone = true; b.goneAt = Game.time; b.trouble = null; b.pax = b.pax.filter(q => q.st === 'dive' || q.st === 'swim');
    b.pilotP = null;
  },
  // sunk: everyone in the water, the line a boat short till the morning
  wrecked(b) {
    b.trouble = { why: 'wreck', t: 0, called: true, bailed: true, said: 1 };
    for (const q of b.pax) if (q.p && q.st !== 'dive' && q.st !== 'swim') this.dive(b, q, true);
    if (this.ride && this.ride.b === b && Acts.cur) Acts.abort();
  },
  // the morning after: a boat back on the line in place of one that's gone (tied up at a landing that's free)
  comeBack(b) {
    if (!this.service() || Time.hour > 7.6 || (b.goneAt && Game.time - b.goneAt < 30)) return;
    if (b.v && !b.v.removed) { if (b.v.isPlayer) return; if (b.v.wtaxi !== b) b.v = null; }
    const free = this.stops.map((st, i) => i).filter(i => !this.taken(b, i) && d2(this.stops[i].B.x, this.stops[i].B.z, Player.x, Player.z) > 120 * 120);
    if (!free.length) return;
    const i = pick(free);
    Object.assign(b, { gone: false, trouble: null, s: this.path.stopS[i], vel: 0, ph: 'dwell', at: i, to: (i + 1) % this.stops.length, t: WTAXI.dwell, pax: [], filled: false, pilotP: null, pilotAt: false, v: null });
    this.spawnBoat(b);
  },
  // ---------- the landings' look ----------
  buildArt() {
    const B = new PBRBuilder(), plank = _c('#9a7a55'), post = _c('#5a4632'), white = _c('#f2efe6'), teal = _c('#14808f'), steel = _c('#8a8e92'), yellow = _c('#f2c12e');
    for (const st of this.stops) {
      const Sg = st.stage, y = st.y, real = Sg.x1 < JX0 || Sg.z0 > QUAY_S2 + 4;
      // the deck and its edge beam; piles at the corners and along the sides, down into the water
      B.box(Sg.x0, Sg.x1, y - 0.22, y, Sg.z0, Sg.z1, plank, RM.wood);
      for (const w of st.walks) {
        if (w.axis === 'z') { B.quad([w.x0, w.ya, w.z0], [w.x0, w.yb, w.z1], [w.x1, w.yb, w.z1], [w.x1, w.ya, w.z0], plank, RM.wood); B.quad([w.x0, w.ya - 0.2, w.z0], [w.x1, w.ya - 0.2, w.z0], [w.x1, w.yb - 0.2, w.z1], [w.x0, w.yb - 0.2, w.z1], post, RM.wood); }
        else B.box(w.x0, w.x1, (w.y || y) - 0.2, w.y || y, w.z0, w.z1, plank, RM.wood);
      }
      const pile = (x, z, top) => B.cyl(x, z, 0.16, 0.16, -SEA_DEEP, top, post, RM.wood, 8);
      const along = (a0, a1, fn) => { const n = Math.max(1, Math.round((a1 - a0) / 3.2)); for (let k = 0; k <= n; k++) fn(a0 + (a1 - a0) * k / n); };
      along(Sg.x0 + 0.15, Sg.x1 - 0.15, x => { pile(x, Sg.z0 + 0.15, y + 0.05); pile(x, Sg.z1 - 0.15, y + (st.face === 'S' ? 0.9 : 0.05)); });
      along(Sg.z0 + 0.15, Sg.z1 - 0.15, z => { pile(Sg.x0 + 0.15, z, y + (st.face === 'W' ? 0.9 : 0.05)); pile(Sg.x1 - 0.15, z, y + (st.face === 'E' ? 0.9 : 0.05)); });
      for (const w of st.walks) if (w.axis !== 'z') along(w.x0, w.x1, x => { pile(x, w.z0 + 0.1, w.y - 0.15); pile(x, w.z1 - 0.1, w.y - 0.15); });
      // rails: white posts and a top rail round the edges that have one (the walls laid out in solid)
      for (const o of st.walls) {
        if (o.kind !== 'solid' || o.h - (o.y0 || 0) < 0.6 || (o.x1 - o.x0 < 0.5 && o.z1 - o.z0 < 0.5)) continue;
        const ns = o.x1 - o.x0 > o.z1 - o.z0, a0 = ns ? o.x0 : o.z0, a1 = ns ? o.x1 : o.z1, c = ns ? (o.z0 + o.z1) / 2 : (o.x0 + o.x1) / 2;
        const yAt = (a) => { for (const w of st.walks) if (w.axis === 'z' && !ns && a >= w.z0 - 0.1 && a <= w.z1 + 0.1 && Math.abs(c - w.x0) < 0.4 + (w.x1 - w.x0)) return lerp(w.ya, w.yb, clamp((a - w.z0) / (w.z1 - w.z0), 0, 1)); for (const w of st.walks) if (w.axis !== 'z' && (ns ? c >= w.z0 - 0.3 && c <= w.z1 + 0.3 && a >= w.x0 - 0.1 && a <= w.x1 + 0.1 : false)) return w.y; return y; };
        // (along the face the boats lie to: a gate where people step across, its posts in the line's teal, a chain
        // across it; the rail itself still stops anyone walking off the edge)
        const fcW = st.face === 'S' || st.face === 'N' ? ns && Math.abs(c - (st.face === 'S' ? Sg.z1 : Sg.z0)) < 0.3 : !ns && Math.abs(c - (st.face === 'W' ? Sg.x0 : Sg.x1)) < 0.3;
        const g = ns ? st.step.x : st.step.z, segs = fcW && g > a0 + 1 && g < a1 - 1 ? [[a0, g - 0.85], [g + 0.85, a1]] : [[a0, a1]];
        for (const [s0, s1] of segs) {
          along(s0, s1, a => { const yy = yAt(a); if (ns) B.box(a - 0.05, a + 0.05, yy, yy + 1.05, c - 0.05, c + 0.05, white, RM.paint); else B.box(c - 0.05, c + 0.05, yy, yy + 1.05, a - 0.05, a + 0.05, white, RM.paint); });
          const ya = yAt(s0), yb = yAt(s1);
          if (ns) B.quadOut([s0, ya + 1.05, c - 0.06], [s1, yb + 1.05, c - 0.06], [s1, yb + 1.05, c + 0.06], [s0, ya + 1.05, c + 0.06], white, RM.paint, [0, 1, 0]);
          else B.quadOut([c - 0.06, ya + 1.05, s0], [c + 0.06, ya + 1.05, s0], [c + 0.06, yb + 1.05, s1], [c - 0.06, yb + 1.05, s1], white, RM.paint, [0, 1, 0]);
          if (ns) B.box(s0, s1, ya + 0.98, ya + 1.08, c - 0.06, c + 0.06, white, RM.paint); else B.box(c - 0.06, c + 0.06, Math.min(ya, yb) + 0.98, Math.min(ya, yb) + 1.08, s0, s1, white, RM.paint);
        }
        if (segs.length > 1) {
          for (const a of [g - 0.85, g + 0.85]) { if (ns) B.box(a - 0.07, a + 0.07, y, y + 1.2, c - 0.07, c + 0.07, teal, RM.paint); else B.box(c - 0.07, c + 0.07, y, y + 1.2, a - 0.07, a + 0.07, teal, RM.paint); }
          for (let k = 0; k < 8; k++) { const a = g - 0.75 + k * 0.214, sag = 0.12 * Math.sin((k + 0.5) / 8 * Math.PI); if (ns) B.box(a - 0.06, a + 0.06, y + 0.88 - sag, y + 0.92 - sag, c - 0.02, c + 0.02, yellow, RM.metal); else B.box(c - 0.02, c + 0.02, y + 0.88 - sag, y + 0.92 - sag, a - 0.06, a + 0.06, yellow, RM.metal); }
        }
      }
      // cleats and fenders along the face the boats tie up to
      const fc = st.face, fx = fc === 'W' ? Sg.x0 : fc === 'E' ? Sg.x1 : null, fz = fc === 'N' ? Sg.z0 : fc === 'S' ? Sg.z1 : null;
      for (const k of [-0.42, -0.14, 0.14, 0.42]) {
        const cx = fx !== null ? fx : (Sg.x0 + Sg.x1) / 2 + (Sg.x1 - Sg.x0) * k, cz = fz !== null ? fz : (Sg.z0 + Sg.z1) / 2 + (Sg.z1 - Sg.z0) * k;
        B.cyl(cx, cz, 0.2, 0.2, y - 0.95, y - 0.1, _c('#1b1d20'), [0.8, 0], 10);
        B.box(cx - 0.12, cx + 0.12, y, y + 0.12, cz - 0.12, cz + 0.12, steel, RM.metal);
      }
      // the bench: slats on two iron legs, facing the water
      { const Bn = st.bench, c = Math.cos(Bn.h), s = Math.sin(Bn.h), bx = Bn.x, bz = Bn.z;
        B.obox(bx, bz, 1.7, 0.42, y + 0.42, y + 0.48, Bn.h, _c('#8a5a32'), RM.wood);
        B.obox(bx - s * 0.22, bz - c * 0.22, 1.7, 0.06, y + 0.5, y + 0.92, Bn.h, _c('#8a5a32'), RM.wood);
        for (const sd of [-0.7, 0.7]) B.obox(bx + c * sd, bz - s * sd, 0.06, 0.42, y, y + 0.48, Bn.h, _c('#2a2d33'), RM.metal);
      }
      // the sign post and the board's frame
      for (const q of [st.sign, st.board]) { B.cyl(q.x - Math.cos(q.h) * 0.55, q.z + Math.sin(q.h) * 0.55, 0.05, 0.05, y, y + 2.3, steel, RM.metal, 8); B.cyl(q.x + Math.cos(q.h) * 0.55, q.z - Math.sin(q.h) * 0.55, 0.05, 0.05, y, y + 2.3, steel, RM.metal, 8); }
      // a lamp post at the boat end
      { const lx = st.sign.x, lz = st.sign.z; void lx; void lz; }
      void real; void teal; void yellow;
    }
    const m = new THREE.Mesh(B.build(), pbrMaterial({ key: 'wtaxi-landings' })); m.castShadow = true; m.receiveShadow = true; scene.add(m);
    this.landM = m;
    this.cutPierRail();
    // the signs (the line's name and the landing's) and the boards (the stops, the hours, the fares, and the next boat)
    for (const st of this.stops) {
      const sg = this.canvasTex(512, 256, (g, w, h) => {
        g.fillStyle = '#14808f'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2c12e'; g.fillRect(0, h - 26, w, 26);
        this.heron(g, 70, 112, 64);
        g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.font = '900 64px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('BLUE HERON', 140, 70, 360);
        g.font = '700 34px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('WATER TAXI', 142, 120, 360);
        g.font = '800 40px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(st.name.toUpperCase(), 142, 180, 360);
      });
      const sm = new THREE.MeshStandardMaterial({ map: sg, roughness: 0.6, emissive: 0xffffff, emissiveMap: sg, emissiveIntensity: 0.08, side: THREE.DoubleSide });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), sm); s.position.set(st.sign.x, st.y + 1.95, st.sign.z); s.rotation.y = st.sign.h; scene.add(s);
      const c = st.boardC = document.createElement('canvas'); c.width = 512; c.height = 512;
      st.boardTex = new THREE.CanvasTexture(c); st.boardTex.colorSpace = THREE.SRGBColorSpace;
      const bm = new THREE.MeshStandardMaterial({ map: st.boardTex, roughness: 0.5, emissive: 0xffffff, emissiveMap: st.boardTex, emissiveIntensity: 0.12 });
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), bm); bd.position.set(st.board.x, st.y + 1.5, st.board.z); bd.rotation.y = st.board.h; scene.add(bd);
      const back = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.26), new THREE.MeshStandardMaterial({ color: 0x14808f, roughness: 0.6 })); back.position.set(st.board.x - Math.sin(st.board.h) * 0.02, st.y + 1.5, st.board.z - Math.cos(st.board.h) * 0.02); back.rotation.y = st.board.h + Math.PI; scene.add(back);
      st.boardM = bm; st.signM = sm;
      st.boardLine = '';
      this.drawBoard(st);
    }
  },
  // the pier's end rail, drawn, where the gangway goes through it: that one bay of it taken out (its triangles
  // folded away), the posts either side left standing
  cutPierRail() {
    if (typeof PierArt === 'undefined' || !PierArt.wood) return 0;
    const w = this.stops[0].walks[0], x0 = w.x0, x1 = w.x1, z0 = PIER.d.z1 - 0.4, z1 = PIER.d.z1 + 0.4, y0 = PIER.y + 0.03, y1 = PIER.y + 1.3;
    let n = 0;
    for (const m of scene.children) {
      if (!m.isMesh || (m.material !== PierArt.wood && m.material !== PierArt.panelM) || m.geometry.index) continue;
      const pa = m.geometry.attributes.position; let hit = false;
      for (let i = 0; i + 2 < pa.count; i += 3) {
        const cx = (pa.getX(i) + pa.getX(i + 1) + pa.getX(i + 2)) / 3, cy = (pa.getY(i) + pa.getY(i + 1) + pa.getY(i + 2)) / 3, cz = (pa.getZ(i) + pa.getZ(i + 1) + pa.getZ(i + 2)) / 3;
        if (cx > x0 && cx < x1 && cz > z0 && cz < z1 && cy > y0 && cy < y1) { for (const k of [1, 2]) pa.setXYZ(i + k, pa.getX(i), pa.getY(i), pa.getZ(i)); hit = true; n++; }
      }
      if (hit) pa.needsUpdate = true;
    }
    this.railCut = n;
    return n;
  },
  // a heron in flight, for the line's signs
  heron(g, x, y, s) {
    g.save(); g.translate(x, y); g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff'; g.lineCap = 'round';
    g.beginPath(); g.ellipse(0, 0, s * 0.42, s * 0.14, -0.15, 0, TAU); g.fill();
    g.lineWidth = s * 0.07; g.beginPath(); g.moveTo(s * 0.35, -s * 0.05); g.quadraticCurveTo(s * 0.55, -s * 0.3, s * 0.62, -s * 0.18); g.stroke();
    g.beginPath(); g.moveTo(s * 0.62, -s * 0.2); g.lineTo(s * 0.86, -s * 0.14); g.lineTo(s * 0.62, -s * 0.13); g.fill();
    g.beginPath(); g.moveTo(-s * 0.1, -s * 0.05); g.quadraticCurveTo(-s * 0.1, -s * 0.7, s * 0.2, -s * 0.62); g.quadraticCurveTo(s * 0.05, -s * 0.3, s * 0.15, -s * 0.02); g.fill();
    g.lineWidth = s * 0.04; g.beginPath(); g.moveTo(-s * 0.38, s * 0.05); g.lineTo(-s * 0.75, s * 0.22); g.stroke();
    g.restore();
  },
  drawBoard(st) {
    const c = st.boardC; if (!c) return;
    const g = c.getContext('2d'), w = c.width, h = c.height;
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#14808f'; g.fillRect(0, 0, w, 96); this.heron(g, 58, 50, 50);
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '900 44px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('BLUE HERON WATER TAXI', 112, 50, 384);
    g.fillStyle = '#123a48'; g.font = '800 34px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(st.name.toUpperCase(), 24, 130, 464);
    g.font = '600 24px "Barlow Semi Condensed", Arial, sans-serif'; g.fillStyle = '#3a4a52';
    const n = this.stops.length;
    for (let k = 1; k < n; k++) {
      const j = (st.i + k) % n, yy = 172 + (k - 1) * 34;
      g.fillStyle = '#14808f'; g.beginPath(); g.arc(36, yy, 7, 0, TAU); g.fill();
      if (k < n - 1) g.fillRect(34, yy, 4, 34);
      g.fillStyle = '#2a3238'; g.fillText(this.stops[j].name, 56, yy, 300);
      const m = this.path ? Math.max(1, Math.round(this.legTimeC(st.i, j) / 60)) : 0;
      g.textAlign = 'right'; g.fillText(m ? `${m} min` : '', 488, yy, 120); g.textAlign = 'left';
    }
    g.fillStyle = '#123a48'; g.font = '600 22px "Barlow Semi Condensed", Arial, sans-serif';
    g.fillText(`Every day 7 am to 11 pm · ${fmtMoney(WTAXI.fare)} a ride · ${fmtMoney(WTAXI.pass)} day pass`, 24, 330, 464);
    g.fillText('No boats in a storm', 24, 360, 464);
    // (the next boat, lit up)
    g.fillStyle = '#101418'; g.fillRect(16, 392, w - 32, 96);
    g.fillStyle = '#ffb547'; g.font = '800 34px "Barlow Semi Condensed", Arial, sans-serif'; g.textAlign = 'center';
    g.fillText(st.boardLine || '', w / 2, 440, w - 60);
    if (st.boardTex) st.boardTex.needsUpdate = true;
  },
  legTimeC(i, j) { const k = i + ':' + j; this._lt = this._lt || {}; return this._lt[k] !== undefined ? this._lt[k] : (this._lt[k] = this.legTime(i, j)); },
  // ---------- the map ----------
  blips() {
    if (!this.ready) return [];
    const out = this.stops.map(st => ({ x: st.ask.x, z: st.ask.z, glyph: '⛴', color: '#1aa8c8', small: true, name: `Blue Heron: ${st.name}`, desc: `Water taxi landing · boats every few minutes, 7 am to 11 pm · ${fmtMoney(WTAXI.fare)} a ride, ${fmtMoney(WTAXI.pass)} a day pass` }));
    for (const b of this.boats) if (b.v && !b.v.removed && !b.gone && b.ph === 'run') out.push({ x: b.v.x, z: b.v.z, glyph: '·', color: '#1aa8c8', small: true, name: `The ${b.name}`, desc: `Blue Heron water taxi, on her way to ${this.stops[b.to].name}` });
    return out;
  },
  // (a new game, a teleport: off the boat)
  reset() { if (this.ride && Acts.cur) Acts.abort(); this.ride = null; this.clearDeck(); },
};
// (what the pilot calls in: a gun pulled aboard a water taxi)
CRIMES.taxiGun = [1.4, 1, 0.9];
