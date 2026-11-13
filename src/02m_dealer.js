// ============================================================
// Larkspur Motor Gallery: a car dealership on the corner of downtown east, a glass showroom with five exotics on
// podiums and a lot out front with the everyday cars, nose to the street. Walk up to any of them to look it over,
// pick a colour and buy it (paid from the bank, registered to your garage at home, waiting at the curb with the
// keys in it); sell one of yours to make room. Here: the site, what's solid, the display spots. Drawn in
// 04q_dealer.js; the sales floor in 10z_dealer.js.
// ============================================================
const DEALER = {
  name: 'Larkspur Motor Gallery',
  // the showroom (glass on the front and the east end), the lot in front of it, the whole site to clear
  room: [1400, 1431, 281, 299], lot: [1400, 1431, 299, 309.4], site: [1399, 1433, 279.5, 313],
  H: 6.4, CL: 5.6, wall: 0.3, door: [1412.6, 1418.4],
  // the cars on show: inside on podiums (h: facing), outside on the lot (angled, nose to the street)
  inside: [
    { type: 'orafo', x: 1405.2, z: 293.4, h: 0.42, col: '#0e4a4a', spin: true },
    { type: 'hyper', x: 1415.5, z: 293.8, h: 0, col: '#121315' },
    { type: 'ombra', x: 1425.8, z: 293.4, h: -0.42, col: '#e8b21e' },
    { type: 'solenne', x: 1409.6, z: 286.3, h: 0.3, col: '#8e0f1c' },
    { type: 'coupe', x: 1421.4, z: 286.3, h: -0.3, col: '#0f1a2b' },
  ],
  outside: [
    { type: 'compact', x: 1402.6, z: 304.6, h: -0.42 }, { type: 'sedan', x: 1406.3, z: 304.4, h: -0.42 },
    { type: 'ssedan', x: 1410.1, z: 304.3, h: -0.42 }, { type: 'suv', x: 1413.9, z: 304.3, h: -0.42 },
    { type: 'pickup', x: 1417.7, z: 304.3, h: 0.42 }, { type: 'van', x: 1421.5, z: 304.3, h: 0.42 },
    { type: 'muscle', x: 1425.2, z: 304.4, h: 0.42 }, { type: 'sports', x: 1428.8, z: 304.6, h: 0.42 },
  ],
  // where a car you've bought waits for you: at the curb in front, facing the way that lane runs (west); up to five
  // along it, then the rest go straight to your garage at home
  handover: { x: 1406, z: 314.6, h: -Math.PI / 2 }, curbSpots: 5,
  desk: { x: 1427.2, z: 283.9 },
  // the pylon sign on the corner of the lot, and the lot's three light poles along its front
  pylon: { x: 1431.9, z: 308.2 },
  poles: [[1404.4, 309.0], [1415.6, 309.0], [1426.8, 309.0]],
  // open from eight in the morning to nine at night; locked up (glass doors shut, nobody in) the rest of it
  hours: [8, 21],
  // list prices (the bank pays); what you get trading one in is a little over half of it
  prices: { solenne: 720000, compact: 16500, sedan: 27900, taxi: 26000, van: 34000, pickup: 41000, muscle: 48000, suv: 58000, sports: 72000, ssedan: 96000, coupe: 185000, super: 280000, ombra: 460000, hyper: 890000, orafo: 1250000 },
};
const Dealer = {
  spots: [],
  at(x, z) { const r = DEALER.room; return x > r[0] && x < r[1] && z > r[2] && z < r[3]; },
  layout() {
    const [x0, x1, z0, z1] = DEALER.site;
    // whatever stood on the corner, and the clutter on it, out to the curb
    Garages.clear({ x0, x1, z0, z1 }, { x0: x0 - 1, x1: x1 + 1, z0: z1 - 1, z1: z1 + 3 });
    // (the curb out front is kept for the cars handed over)
    const hd = DEALER.handover, hx1 = hd.x + (DEALER.curbSpots - 1) * 6.2;
    for (let i = City.parking.length - 1; i >= 0; i--) { const p = City.parking[i]; if (Math.abs(p.z - hd.z) < 3 && p.x > hd.x - 6 && p.x < hx1 + 6) City.parking.splice(i, 1); }
    // the showroom's walls: glass all round but the back and the west end, a door in the middle of the front
    const [rx0, rx1, rz0, rz1] = DEALER.room, w = DEALER.wall, H = DEALER.H, d = DEALER.door;
    const box = (a, b, c, e, h, kind = 'bldg', y0) => { const B = { x0: a, x1: b, z0: c, z1: e, h, kind }; if (y0) B.y0 = y0; City.boxes.push(B); return B; };
    box(rx0, rx1, rz0, rz0 + w, H);
    box(rx0, rx0 + w, rz0, rz1, H);
    // (the glass, pane by pane between the mullions: each one can be broken, by a car or a bullet; the corners are solid)
    DEALER.panes = [];
    const pane = (side, a, b) => {
      const B = side === 'S' ? box(a, b, rz1 - w, rz1, H, 'glass') : box(rx1 - w, rx1, a, b, H, 'glass');
      B.pane = DEALER.panes.length; DEALER.panes.push({ side, a, b, box: B });
    };
    box(rx0, rx0 + 0.3, rz1 - w, rz1, H); box(rx1 - 0.3, rx1, rz1 - w, rz1, H); box(rx1 - w, rx1, rz0, rz0 + 0.3, H);
    for (let x = rx0 + 0.3; x < rx1 - 0.3; x += 3.1) {
      const xa = x, xb = Math.min(x + 3.1, rx1 - 0.3);
      if (xb > d[0] && xa < d[1]) { if (xa < d[0]) pane('S', xa, d[0]); if (xb > d[1]) pane('S', d[1], xb); } else pane('S', xa, xb);
    }
    for (let z = rz0 + 0.3; z < rz1 - 0.3; z += 3.1) pane('E', z, Math.min(z + 3.1, rz1 - 0.3));
    box(d[0], d[1], rz1 - w, rz1, H, 'over', 2.7);
    // the doors: open in business hours, shut and locked (glass, so they break too) after
    DEALER.doorBox = box(d[0], d[1], rz1 - w, rz1, 2.7, 'glass');
    DEALER.doorBox.door = true; DEALER.doorBox.dead = true;
    box(rx0, rx1, rz0, rz1, H + 0.5, 'over', DEALER.CL);
    // the reception desk
    box(DEALER.desk.x - 1.4, DEALER.desk.x + 1.4, DEALER.desk.z - 0.45, DEALER.desk.z + 0.45, 1.1);
    // the pylon sign
    const py = DEALER.pylon; box(py.x - 0.15, py.x + 0.15, py.z - 0.65, py.z + 0.65, 7);
    for (const [x, z] of DEALER.poles) City.circles.push({ x, z, r: 0.14, h: 6, kind: 'solid', ref: null });
    // (the display spots, with their podiums inside)
    this.spots = [...DEALER.inside.map(s => Object.assign({ in: true }, s)), ...DEALER.outside.map(s => Object.assign({ in: false }, s))];
  },
};
