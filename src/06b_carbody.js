// ============================================================
// Car bodies: smooth shells lofted from rounded cross-sections, with real
// glass areas, wrap-around light clusters, grilles, mirrors and trim.
// All designs are original.
// ============================================================

// monotone cubic interpolation through [x, y] points (x ascending): smooth, never overshoots
function monoCurve(pts) {
  const n = pts.length, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / ((xs[i + 1] - xs[i]) || 1e-6));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  return x => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

// u runs from the rear bumper (0) to the front bumper (1). Heights in metres; hw/tw are fractions of half the width.
// top: silhouette from the side. belt: the shoulder line under the windows. hw: plan-view width. tw: roof width.
// win: side windows, windshield (ws) and rear window (rw) spans; pillars: B-pillar positions; door: the driver's door span.
const CAR_DESIGNS = {
  hatch: {
    top: [[0, 0.64], [0.015, 0.8], [0.035, 0.98], [0.055, 1.16], [0.085, 1.36], [0.14, 1.46], [0.35, 1.48], [0.53, 1.46], [0.6, 1.33], [0.67, 1.13], [0.72, 0.98], [0.82, 0.9], [0.92, 0.84], [0.97, 0.76], [1, 0.62]],
    belt: [[0, 0.64], [0.02, 0.84], [0.08, 0.93], [0.5, 0.95], [0.85, 0.88], [0.97, 0.78], [1, 0.64]],
    hw: [[0, 0.9], [0.06, 0.98], [0.2, 1.0], [0.8, 1.0], [0.93, 0.97], [1, 0.9]],
    tw: [[0, 0.78], [0.5, 0.8], [1, 0.76]],
    sill: 0.25, rearY: 0.32, frontY: 0.27, nose: 0.17, tail: 0.12,
    win: { side: [0.095, 0.712], ws: [0.53, 0.722], rw: [0.02, 0.112] }, pillars: [0.42], door: [0.423, 0.7], rearDoor: [0.14, 0.415],
    seat: [0.42, 0.52, 0.47], rim: 'steel', face: { head: [0.5, 1.3, 0.6, 0.9, 0.66, 0.94], grille: [0, 0.4, 0.5, 0.78, 0.55, 0.78], bars: 2, frame: 'satin', intake: [0, 0.62, 0.06, 0.34, 0.1, 0.3], plate: 0.2, tail: [0.5, 1.35, 0.55, 0.92, 0.5, 0.96], plateR: 0.42, exh: [0.55, 0.1, 0.03, 1] },
  },
  sedan: {
    top: [[0, 0.66], [0.02, 0.84], [0.06, 0.93], [0.14, 0.965], [0.205, 0.985], [0.25, 1.1], [0.3, 1.3], [0.345, 1.4], [0.45, 1.445], [0.56, 1.425], [0.62, 1.3], [0.68, 1.12], [0.715, 1.0], [0.8, 0.95], [0.9, 0.9], [0.96, 0.83], [0.985, 0.74], [1, 0.66]],
    belt: [[0, 0.66], [0.03, 0.84], [0.1, 0.92], [0.5, 0.95], [0.75, 0.93], [0.93, 0.86], [0.98, 0.76], [1, 0.68]],
    hw: [[0, 0.9], [0.06, 0.975], [0.17, 1.0], [0.5, 0.995], [0.83, 1.0], [0.94, 0.975], [1, 0.9]],
    tw: [[0, 0.74], [0.4, 0.78], [0.6, 0.76], [1, 0.72]],
    sill: 0.27, rearY: 0.34, frontY: 0.29, nose: 0.2, tail: 0.17,
    win: { side: [0.235, 0.705], ws: [0.575, 0.718], rw: [0.2, 0.352] }, pillars: [0.47], door: [0.472, 0.7], rearDoor: [0.25, 0.468],
    seat: [0.41, 0.5, 0.49], rim: 'lux', face: { head: [0.52, 1.45, 0.7, 0.96, 0.78, 0.98], grille: [0, 0.46, 0.46, 0.8, 0.5, 0.78], bars: 3, intake: [0, 0.7, 0.05, 0.3, 0.1, 0.26], plate: 0.2, tail: [0.42, 1.6, 0.66, 0.97, 0.72, 0.98], plateR: 0.45, diff: [0, 0.75, 0.0, 0.16, 0.0, 0.12], exh: [0.6, 0.1, 0.035, 1] }, trunk: true,
  },
  muscle: {
    top: [[0, 0.72], [0.02, 0.9], [0.05, 0.99], [0.1, 0.985], [0.17, 0.99], [0.22, 1.05], [0.32, 1.22], [0.42, 1.33], [0.5, 1.345], [0.57, 1.33], [0.62, 1.2], [0.67, 1.06], [0.7, 1.0], [0.8, 0.98], [0.88, 0.97], [0.95, 0.93], [0.985, 0.82], [1, 0.72]],
    belt: [[0, 0.72], [0.03, 0.9], [0.1, 0.97], [0.5, 0.97], [0.9, 0.93], [0.98, 0.82], [1, 0.73]],
    hw: [[0, 0.92], [0.06, 0.98], [0.16, 1.02], [0.3, 0.98], [0.6, 0.975], [0.84, 1.0], [0.95, 0.98], [1, 0.92]],
    tw: [[0, 0.7], [0.45, 0.72], [1, 0.7]],
    sill: 0.27, rearY: 0.33, frontY: 0.27, nose: 0.2, tail: 0.16,
    win: { side: [0.33, 0.688], ws: [0.565, 0.703], rw: [0.2, 0.43] }, pillars: [], door: [0.44, 0.688],
    seat: [0.4, 0.47, 0.46], rim: 'sport', face: { grille: [0, 1.0, 0.42, 0.88, 0.45, 0.86], bars: 2, head: [0.66, 0.94, 0.52, 0.84], head2: [0.42, 0.62, 0.52, 0.84], drl: 'none', intake: [0, 0.62, 0.05, 0.3], plate: 0.18, tail: [0.1, 1.25, 0.6, 0.94], plateR: 0.36, exh: [0.62, 0.1, 0.045, 1] }, trunk: true,
    scoop: true,
  },
  sports: {
    top: [[0, 0.66], [0.02, 0.83], [0.05, 0.9], [0.12, 0.89], [0.17, 0.9], [0.22, 0.97], [0.3, 1.08], [0.4, 1.17], [0.47, 1.2], [0.55, 1.185], [0.6, 1.08], [0.66, 0.92], [0.69, 0.86], [0.8, 0.8], [0.9, 0.74], [0.96, 0.66], [1, 0.52]],
    belt: [[0, 0.66], [0.03, 0.82], [0.12, 0.87], [0.45, 0.86], [0.7, 0.82], [0.9, 0.72], [1, 0.54]],
    hw: [[0, 0.9], [0.06, 0.98], [0.18, 1.02], [0.4, 0.97], [0.82, 1.0], [0.94, 0.96], [1, 0.86]],
    tw: [[0, 0.66], [0.45, 0.68], [1, 0.62]],
    sill: 0.22, rearY: 0.3, frontY: 0.2, nose: 0.22, tail: 0.16,
    win: { side: [0.31, 0.675], ws: [0.545, 0.69], rw: [0.2, 0.4] }, pillars: [], door: [0.43, 0.675],
    seat: [0.42, 0.4, 0.42], rim: 'sport', skirt: true, face: { head: [0.48, 1.55, 0.68, 0.94, 0.8, 0.99], grille: [0, 0.38, 0.32, 0.64, 0.36, 0.6], frame: 'satin', intake: [0.5, 0.86, 0.06, 0.44, 0.1, 0.4], lip: [0, 1.0, 0.0, 0.05], plate: 0.48, tail: [0.36, 1.5, 0.7, 0.93, 0.74, 0.96], tailBar: [0, 0.36, 0.8, 0.86], plateR: 0.42, diff: [0, 0.78, 0.0, 0.22, 0.0, 0.16], exh: [0.55, 0.12, 0.04, 2, 0.1] }, trunk: true,
  },
  van: {
    top: [[0, 2.12], [0.005, 2.22], [0.02, 2.27], [0.05, 2.29], [0.5, 2.3], [0.8, 2.27], [0.84, 2.0], [0.88, 1.55], [0.905, 1.3], [0.95, 1.18], [0.985, 1.05], [1, 0.9]],
    belt: [[0, 1.14], [0.015, 1.18], [0.1, 1.2], [0.85, 1.2], [0.96, 1.12], [1, 0.92]],
    hw: [[0, 0.96], [0.04, 1.0], [0.9, 1.0], [0.97, 0.97], [1, 0.92]],
    tw: [[0, 0.95], [0.6, 0.96], [0.85, 0.9], [1, 0.88]],
    sill: 0.36, rearY: 0.42, frontY: 0.36, nose: 0.24, tail: 0.07,
    win: { side: [0.7, 0.9], ws: [0.82, 0.906], rw: null }, pillars: [], door: [0.72, 0.89], cargo: [0.04, 0.68],
    seat: [0.42, 0.78, 0.76], rim: 'steel', crownRoof: 0.02, face: { head: [0.5, 1.2, 0.68, 0.95, 0.66, 0.97], grille: [0, 0.5, 0.42, 0.76], bars: 3, frame: 'satin', intake: [0, 0.7, 0.04, 0.3], plate: 0.2, tail: [0.84, 1.5, 0.36, 1.2], plateR: 0.22, rearGlass: [0.05, 0.8, 1.42, 2.25], rearSplit: true },
  },
  pickup: {
    top: [[0, 1.17], [0.02, 1.18], [0.395, 1.18], [0.41, 1.45], [0.425, 1.8], [0.45, 1.86], [0.62, 1.86], [0.67, 1.65], [0.73, 1.3], [0.8, 1.2], [0.92, 1.16], [0.98, 1.06], [1, 0.9]],
    belt: [[0, 1.12], [0.4, 1.12], [0.5, 1.15], [0.9, 1.1], [0.98, 1.0], [1, 0.9]],
    hw: [[0, 0.97], [0.03, 1.0], [0.9, 1.0], [0.97, 0.97], [1, 0.92]],
    tw: [[0, 0.92], [0.4, 0.92], [0.45, 0.8], [0.7, 0.8], [1, 0.8]],
    sill: 0.42, rearY: 0.5, frontY: 0.42, nose: 0.2, tail: 0.05,
    win: { side: [0.435, 0.722], ws: [0.62, 0.735], rw: [0.405, 0.432] }, pillars: [], door: [0.5, 0.72], bed: [0.015, 0.4],
    seat: [0.42, 0.74, 0.6], rim: 'steel', face: { head: [0.56, 1.25, 0.62, 0.92], grille: [0, 0.56, 0.38, 0.84, 0.4, 0.82], bars: 2, intake: [0, 0.66, 0.04, 0.28], plate: 0.18, tail: [0.82, 1.6, 0.35, 0.96], plateR: 0.3, exh: [0.7, 0.05, 0.045, 1] },
  },
  hyper: {
    top: [[0, 0.8], [0.015, 0.93], [0.05, 1.0], [0.12, 0.99], [0.25, 1.0], [0.33, 1.03], [0.38, 1.08], [0.42, 1.13], [0.5, 1.15], [0.57, 1.13], [0.63, 1.0], [0.69, 0.87], [0.72, 0.82], [0.8, 0.76], [0.9, 0.7], [0.96, 0.6], [1, 0.46]],
    belt: [[0, 0.8], [0.03, 0.92], [0.2, 0.95], [0.4, 0.88], [0.55, 0.84], [0.75, 0.78], [0.9, 0.68], [1, 0.48]],
    hw: [[0, 0.94], [0.07, 1.0], [0.17, 1.02], [0.38, 0.96], [0.55, 0.95], [0.83, 1.0], [0.95, 0.97], [1, 0.9]],
    tw: [[0, 0.5], [0.3, 0.55], [0.5, 0.62], [0.7, 0.58], [1, 0.55]],
    sill: 0.2, rearY: 0.28, frontY: 0.16, nose: 0.24, tail: 0.2,
    win: { side: [0.42, 0.705], ws: [0.57, 0.725], rw: [0.38, 0.425] }, pillars: [], door: [0.47, 0.7], intake: [0.33, 0.455],
    seat: [0.38, 0.36, 0.53], rim: 'turbine', skirt: true, face: { head: [0.52, 1.6, 0.66, 0.9, 0.82, 1.0], intake: [0, 0.4, 0.06, 0.5, 0.1, 0.44], intake2: [0.52, 0.92, 0.06, 0.58, 0.12, 0.6], lip: [0, 1.05, 0.0, 0.05, 0.0, 0.06], plate: 0.26, tail: [0.62, 1.4, 0.76, 0.94, 0.8, 0.96], tailBar: [0, 0.62, 0.84, 0.89], plateR: 0.56, diff: [0, 0.9, 0.0, 0.34, 0.0, 0.26], exh: [0, 0.3, 0.05, 2, 0.12] },
    vent: true,
  },
  super: {
    top: [[0, 0.86], [0.02, 0.95], [0.06, 1.0], [0.15, 0.98], [0.3, 1.0], [0.38, 1.05], [0.43, 1.12], [0.5, 1.17], [0.58, 1.15], [0.64, 1.02], [0.7, 0.88], [0.74, 0.8], [0.85, 0.72], [0.94, 0.62], [1, 0.48]],
    belt: [[0, 0.86], [0.04, 0.95], [0.25, 0.95], [0.45, 0.88], [0.7, 0.8], [0.9, 0.66], [1, 0.5]],
    hw: [[0, 0.95], [0.08, 1.0], [0.17, 1.02], [0.4, 0.95], [0.6, 0.96], [0.83, 1.0], [0.96, 0.96], [1, 0.88]],
    tw: [[0, 0.55], [0.5, 0.64], [1, 0.58]],
    sill: 0.19, rearY: 0.27, frontY: 0.15, nose: 0.22, tail: 0.14,
    win: { side: [0.43, 0.725], ws: [0.58, 0.745], rw: [0.36, 0.43] }, pillars: [], door: [0.47, 0.72], intake: [0.33, 0.46],
    seat: [0.38, 0.36, 0.52], rim: 'sport', skirt: true, wing: true, face: { head: [0.56, 1.7, 0.7, 0.92, 0.84, 1.0], intake: [0, 0.34, 0.06, 0.4, 0.06, 0.36], intake2: [0.44, 0.97, 0.06, 0.5, 0.12, 0.56], lip: [0, 1.05, 0.0, 0.05], plate: 0.22, tail: [0.58, 1.45, 0.7, 0.92, 0.74, 0.96], rearVent: [0, 0.54, 0.6, 0.94, 0.62, 0.92], plateR: 0.47, diff: [0, 0.85, 0.0, 0.36, 0.0, 0.3], exh: [0.2, 0.32, 0.045, 1] },
  },
  // the Ombra Taglio: a wedge, one straight line from the nose up the windscreen, angular lamps, a cut-off tail
  wedge: {
    top: [[0, 0.93], [0.012, 0.99], [0.04, 1.01], [0.12, 1.0], [0.22, 1.0], [0.3, 1.02], [0.37, 1.07], [0.43, 1.11], [0.49, 1.12], [0.54, 1.09], [0.59, 1.0], [0.65, 0.88], [0.72, 0.76], [0.8, 0.66], [0.88, 0.57], [0.94, 0.49], [0.985, 0.41], [1, 0.35]],
    belt: [[0, 0.9], [0.04, 0.95], [0.22, 0.93], [0.42, 0.86], [0.56, 0.79], [0.74, 0.67], [0.9, 0.52], [1, 0.37]],
    hw: [[0, 0.96], [0.06, 1.0], [0.16, 1.03], [0.31, 0.97], [0.45, 0.93], [0.6, 0.95], [0.81, 1.0], [0.95, 0.98], [1, 0.9]],
    tw: [[0, 0.5], [0.45, 0.6], [1, 0.54]],
    sill: 0.18, rearY: 0.25, frontY: 0.12, nose: 0.2, tail: 0.12,
    win: { side: [0.435, 0.695], ws: [0.545, 0.725], rw: [0.36, 0.435] }, pillars: [], door: [0.46, 0.69], intake: [0.31, 0.45],
    seat: [0.4, 0.34, 0.52], rim: 'turbine', skirt: true, vent: true, wing: true,
    face: { head: [0.5, 1.75, 0.6, 0.8, 0.72, 0.9], drl: 'bottom', intake: [0, 0.5, 0.04, 0.48, 0.06, 0.4], intake2: [0.56, 0.98, 0.04, 0.5, 0.1, 0.58], lip: [0, 1.06, 0.0, 0.05, 0.0, 0.06], plate: 0.2, tail: [0.22, 1.5, 0.74, 0.88, 0.77, 0.9], tailBar: [0, 0.22, 0.76, 0.86], rearVent: [0, 0.62, 0.34, 0.7, 0.3, 0.68], plateR: 0.2, diff: [0, 0.9, 0.0, 0.3, 0.0, 0.24], exh: [0, 0.5, 0.05, 2, 0.14] },
  },
  // the Orafo Filigrana: a teardrop canopy between swollen wings, stacked round lamps, four exhausts in the middle
  teardrop: {
    top: [[0, 0.8], [0.02, 0.91], [0.06, 0.96], [0.12, 0.97], [0.2, 0.97], [0.28, 0.99], [0.36, 1.06], [0.43, 1.12], [0.5, 1.14], [0.57, 1.11], [0.63, 0.99], [0.68, 0.88], [0.72, 0.82], [0.8, 0.78], [0.88, 0.74], [0.95, 0.66], [1, 0.52]],
    belt: [[0, 0.8], [0.04, 0.92], [0.18, 0.95], [0.35, 0.89], [0.5, 0.83], [0.7, 0.8], [0.85, 0.76], [0.95, 0.66], [1, 0.52]],
    hw: [[0, 0.86], [0.05, 0.96], [0.17, 1.04], [0.3, 0.95], [0.45, 0.86], [0.6, 0.88], [0.78, 1.04], [0.92, 0.99], [1, 0.84]],
    tw: [[0, 0.36], [0.35, 0.46], [0.5, 0.52], [0.65, 0.46], [1, 0.4]], crownRoof: 0.06,
    sill: 0.2, rearY: 0.3, frontY: 0.18, nose: 0.24, tail: 0.2,
    win: { side: [0.41, 0.7], ws: [0.57, 0.725], rw: [0.36, 0.42] }, pillars: [], door: [0.45, 0.69], intake: [0.32, 0.44],
    seat: [0.38, 0.36, 0.52], rim: 'lux', skirt: true,
    // the snorkel on the roof behind the cockpit, feeding the engine, its mouth in black
    addons: ({ extra, extraDark, B, white, black }) => {
      const u = 0.415, y = B.top(u) + 0.035, z = B.zOf(u);
      extra.addGeo(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, Math.PI / 2), white, M4(0, y - 0.03, z, 0, 0, 0, 0.15, 0.12, 0.42));
      extraDark.addGeo(new THREE.CircleGeometry(1, 14, 0, Math.PI), black, M4(0, y - 0.025, z + 0.405, -0.25, 0, 0, 0.11, 0.075, 1));
    },
    face: { head: [0.58, 1.5, 0.64, 0.94, 0.7, 0.98], head2: [0.66, 1.15, 0.36, 0.56, 0.4, 0.6], intake: [0, 0.4, 0.06, 0.46, 0.06, 0.4], lip: [0, 1.0, 0.0, 0.05], plate: 0.24, tail: [0.56, 1.3, 0.6, 0.9, 0.64, 0.92], rearVent: [0, 0.5, 0.3, 0.74, 0.3, 0.72], plateR: 0.18, diff: [0, 0.86, 0.0, 0.26, 0.0, 0.2], exh: [0, 0.56, 0.042, 4, 0.095] },
  },
  coupe: {
    top: [[0, 0.74], [0.02, 0.9], [0.06, 0.98], [0.15, 1.0], [0.2, 1.02], [0.28, 1.14], [0.38, 1.3], [0.47, 1.36], [0.56, 1.34], [0.62, 1.2], [0.67, 1.06], [0.7, 1.0], [0.8, 0.97], [0.9, 0.94], [0.96, 0.86], [1, 0.72]],
    belt: [[0, 0.74], [0.03, 0.9], [0.12, 0.96], [0.5, 0.95], [0.85, 0.9], [0.97, 0.8], [1, 0.74]],
    hw: [[0, 0.9], [0.06, 0.97], [0.16, 1.0], [0.5, 0.98], [0.84, 1.0], [0.95, 0.97], [1, 0.9]],
    tw: [[0, 0.68], [0.5, 0.72], [1, 0.66]],
    sill: 0.26, rearY: 0.32, frontY: 0.26, nose: 0.22, tail: 0.18,
    win: { side: [0.3, 0.69], ws: [0.56, 0.703], rw: [0.19, 0.38] }, pillars: [], door: [0.44, 0.69],
    seat: [0.4, 0.46, 0.46], rim: 'lux', face: { head: [0.5, 1.5, 0.72, 0.96, 0.8, 0.98], grille: [0, 0.34, 0.4, 0.82, 0.46, 0.78], bars: 4, intake: [0, 0.8, 0.04, 0.26], plate: 0.18, tail: [0.36, 1.6, 0.72, 0.95, 0.76, 0.97], plateR: 0.45, diff: [0, 0.68, 0.0, 0.18], exh: [0.56, 0.1, 0.04, 2, 0.1] }, trunk: true,
  },
  ssedan: {
    top: [[0, 0.68], [0.02, 0.86], [0.06, 0.95], [0.14, 0.98], [0.19, 1.0], [0.25, 1.15], [0.32, 1.33], [0.38, 1.4], [0.47, 1.42], [0.56, 1.4], [0.62, 1.27], [0.68, 1.1], [0.71, 1.0], [0.8, 0.95], [0.9, 0.9], [0.96, 0.82], [0.99, 0.72], [1, 0.66]],
    belt: [[0, 0.68], [0.03, 0.86], [0.1, 0.94], [0.5, 0.96], [0.8, 0.93], [0.95, 0.85], [1, 0.68]],
    hw: [[0, 0.9], [0.06, 0.975], [0.16, 1.0], [0.84, 1.0], [0.95, 0.975], [1, 0.9]],
    tw: [[0, 0.72], [0.45, 0.75], [1, 0.7]],
    sill: 0.25, rearY: 0.32, frontY: 0.25, nose: 0.22, tail: 0.17,
    win: { side: [0.23, 0.7], ws: [0.56, 0.712], rw: [0.185, 0.385] }, pillars: [0.465], door: [0.468, 0.695], rearDoor: [0.245, 0.462],
    seat: [0.41, 0.46, 0.5], rim: 'sport', skirt: true, face: { head: [0.44, 1.55, 0.72, 0.96, 0.78, 0.98], grille: [0, 0.3, 0.42, 0.8, 0.46, 0.76], intake: [0.36, 0.84, 0.05, 0.4, 0.08, 0.36], intake2: [0, 0.34, 0.05, 0.28], plate: 0.2, tail: [0.34, 1.65, 0.72, 0.95, 0.76, 0.97], plateR: 0.46, diff: [0, 0.7, 0.0, 0.18], exh: [0.58, 0.1, 0.042, 2, 0.1] }, trunk: true,
  },
  suv: {
    top: [[0, 1.02], [0.01, 1.22], [0.025, 1.46], [0.045, 1.62], [0.075, 1.71], [0.12, 1.75], [0.5, 1.76], [0.6, 1.73], [0.66, 1.5], [0.71, 1.28], [0.74, 1.2], [0.85, 1.12], [0.94, 1.06], [0.98, 0.96], [1, 0.82]],
    belt: [[0, 1.0], [0.03, 1.08], [0.1, 1.12], [0.5, 1.14], [0.85, 1.1], [0.97, 1.0], [1, 0.84]],
    hw: [[0, 0.92], [0.05, 0.98], [0.16, 1.0], [0.84, 1.0], [0.95, 0.97], [1, 0.9]],
    tw: [[0, 0.82], [0.5, 0.84], [1, 0.8]],
    sill: 0.4, rearY: 0.46, frontY: 0.4, nose: 0.2, tail: 0.12,
    win: { side: [0.07, 0.728], ws: [0.6, 0.742], rw: [0.014, 0.062] }, pillars: [0.48, 0.25], door: [0.485, 0.725], rearDoor: [0.27, 0.478],
    seat: [0.41, 0.72, 0.53], rim: 'lux', rails: true, privacy: true, face: { head: [0.46, 1.4, 0.76, 0.98, 0.78, 0.99], grille: [0, 0.44, 0.4, 0.86, 0.42, 0.84], bars: 3, intake: [0, 0.7, 0.04, 0.3], fog: [0.74, 0.9, 0.14, 0.26], plate: 0.18, tail: [0.52, 1.5, 0.64, 0.97, 0.7, 0.98], plateR: 0.36, diff: [0, 0.6, 0.0, 0.2], exh: [0.6, 0.08, 0.04, 1] },
  },
  // an armored rescue truck: flat armor panels, a short upright nose, small thick windows, big tyres
  armored: {
    top: [[0, 2.6], [0.012, 2.74], [0.03, 2.8], [0.6, 2.82], [0.645, 2.78], [0.7, 2.0], [0.725, 1.86], [0.85, 1.82], [0.97, 1.78], [1, 1.72]],
    belt: [[0, 1.74], [0.04, 1.8], [0.6, 1.84], [0.68, 1.83], [0.72, 1.78], [0.97, 1.7], [1, 1.66]],
    hw: [[0, 0.95], [0.025, 1.0], [0.96, 1.0], [0.99, 0.97], [1, 0.94]],
    tw: [[0, 0.9], [0.6, 0.9], [0.68, 0.87], [1, 0.84]],
    sill: 0.64, rearY: 0.7, frontY: 0.68, nose: 0.09, tail: 0.05, crownRoof: 0.012, crownHood: 0.015,
    win: { side: [0.505, 0.648], ws: [0.652, 0.71], rw: null }, pillars: [], door: [0.5, 0.645], cargo: [0.03, 0.49],
    seat: [0.42, 1.38, 0.57], rim: 'steel', face: { head: [0.62, 0.9, 0.62, 0.8], grille: [0, 0.52, 0.28, 0.9], bars: 6, frame: 'satin', plate: 0.14, tail: [0.78, 1.15, 0.48, 0.66], plateR: 0.22, rearGlass: [0.12, 0.6, 1.28, 1.62], rearSplit: true },
    armorRibs: true,
  },
  // military: a wide, low utility truck with a flat bonnet, two-pane screen and a gunner's ring on the roof
  mutt: {
    top: [[0, 1.5], [0.02, 1.7], [0.06, 1.8], [0.14, 1.84], [0.555, 1.84], [0.58, 1.8], [0.63, 1.42], [0.66, 1.33], [0.9, 1.29], [0.98, 1.25], [1, 1.13]],
    belt: [[0, 1.18], [0.05, 1.29], [0.55, 1.32], [0.62, 1.3], [0.66, 1.26], [0.98, 1.21], [1, 1.1]],
    hw: [[0, 0.96], [0.02, 1.0], [0.98, 1.0], [1, 0.96]],
    tw: [[0, 0.76], [0.55, 0.8], [0.62, 0.86], [1, 0.86]],
    sill: 0.6, rearY: 0.72, frontY: 0.6, nose: 0.04, tail: 0.04, crownRoof: 0.01, crownHood: 0.02,
    win: { side: [0.25, 0.572], ws: [0.585, 0.632], rw: [0.06, 0.125] }, pillars: [0.405], door: [0.408, 0.572], rearDoor: [0.255, 0.4],
    seat: [0.42, 0.98, 0.47], rim: 'steel', face: { head: [0.6, 0.82, 0.45, 0.78], grille: [0, 0.5, 0.18, 0.95], bars: 7, frame: 'satin', tail: [0.76, 0.96, 0.35, 0.62] },
  },
  // an MRAP: a tall armored body on a V-shaped hull, small thick windows, a ring mount on top
  mrap: {
    top: [[0, 2.55], [0.02, 2.74], [0.05, 2.84], [0.6, 2.88], [0.645, 2.8], [0.7, 2.18], [0.73, 1.98], [0.9, 1.9], [0.97, 1.8], [1, 1.6]],
    belt: [[0, 1.76], [0.05, 1.86], [0.6, 1.9], [0.69, 1.86], [0.73, 1.8], [0.97, 1.7], [1, 1.52]],
    hw: [[0, 0.95], [0.03, 1.0], [0.97, 1.0], [1, 0.92]],
    tw: [[0, 0.86], [0.6, 0.86], [0.68, 0.84], [1, 0.82]],
    sill: 0.72, rearY: 0.8, frontY: 0.78, nose: 0.06, tail: 0.04, crownRoof: 0.01, crownHood: 0.015,
    win: { side: [0.52, 0.645], ws: [0.652, 0.715], rw: null }, pillars: [0.585], door: [0.52, 0.64], cargo: [0.03, 0.5],
    seat: [0.42, 1.5, 0.58], rim: 'steel', face: { head: [0.6, 0.86, 0.5, 0.72], grille: [0, 0.5, 0.3, 0.95], bars: 5, frame: 'satin', tail: [0.78, 1.08, 0.4, 0.6], rearGlass: [0.15, 0.55, 1.16, 1.42], rearSplit: true },
  },
  // the 6x6 cargo truck: a flat-fronted cab over the engine and a bed under a canvas cover (the cover is an extra)
  cargo6: {
    top: [[0, 1.62], [0.008, 1.64], [0.72, 1.64], [0.735, 2.2], [0.75, 2.76], [0.77, 2.86], [0.955, 2.86], [0.975, 2.7], [0.987, 2.3], [1, 2.16]],
    belt: [[0, 1.52], [0.72, 1.54], [0.75, 1.95], [0.95, 2.02], [0.985, 2.06], [1, 2.02]],
    hw: [[0, 0.98], [0.01, 1.0], [0.99, 1.0], [1, 0.98]],
    tw: [[0, 0.98], [0.72, 0.98], [0.76, 0.92], [1, 0.9]],
    sill: 0.92, rearY: 1.0, frontY: 0.78, nose: 0.05, tail: 0.03, crownRoof: 0.012, crownHood: 0.012,
    win: { side: [0.78, 0.952], ws: [0.957, 0.987], rw: null }, pillars: [], door: [0.79, 0.945], bed: [0.008, 0.722],
    seat: [0.42, 1.78, 0.87], rim: 'steel', face: { head: [0.64, 0.9, 0.08, 0.2], grille: [0, 0.42, 0.3, 0.72], bars: 4, frame: 'satin', tail: [0.8, 1.2, 0.02, 0.14] },
  },
  // the 8x8 tanker: the same cab, a long chassis for the tank (the tank itself is an extra)
  tanker8: {
    top: [[0, 1.5], [0.006, 1.52], [0.77, 1.52], [0.785, 2.2], [0.8, 2.76], [0.815, 2.86], [0.965, 2.86], [0.98, 2.7], [0.99, 2.3], [1, 2.16]],
    belt: [[0, 1.42], [0.77, 1.44], [0.8, 1.95], [0.96, 2.02], [0.988, 2.06], [1, 2.02]],
    hw: [[0, 0.98], [0.01, 1.0], [0.99, 1.0], [1, 0.98]],
    tw: [[0, 0.98], [0.77, 0.98], [0.8, 0.92], [1, 0.9]],
    sill: 0.95, rearY: 1.02, frontY: 0.8, nose: 0.04, tail: 0.02, crownRoof: 0.012, crownHood: 0.012,
    win: { side: [0.826, 0.962], ws: [0.966, 0.99], rw: null }, pillars: [], door: [0.832, 0.958], bed: [0.006, 0.772],
    seat: [0.42, 1.78, 0.9], rim: 'steel', face: { head: [0.64, 0.9, 0.08, 0.2], grille: [0, 0.42, 0.3, 0.72], bars: 4, frame: 'satin', tail: [0.8, 1.2, 0.02, 0.14] },
  },
  // the 8x8 APC: no glass at all, a sloped glacis, upper hull sides leaning in, a weapon station on the roof
  apc8: {
    top: [[0, 2.12], [0.012, 2.28], [0.04, 2.34], [0.8, 2.36], [0.88, 2.24], [0.95, 1.9], [1, 1.46]],
    belt: [[0, 1.52], [0.03, 1.6], [0.84, 1.62], [0.93, 1.5], [1, 1.32]],
    hw: [[0, 0.96], [0.03, 1.0], [0.96, 1.0], [1, 0.93]],
    tw: [[0, 0.72], [0.5, 0.73], [1, 0.7]],
    sill: 0.62, rearY: 0.7, frontY: 0.72, nose: 0.06, tail: 0.04, crownRoof: 0.004, crownHood: 0.006,
    win: { side: [-1, -0.99], ws: [-1, -0.99], rw: null }, pillars: [], door: [0.14, 0.3], roofU: 0.5,
    noDoorCut: true, noSeams: true, noMirrors: true, noInterior: true,
    seat: [0.42, 1.36, 0.82], rim: 'steel', face: { head: [0.76, 0.96, 0.5, 0.72], tail: [0.8, 1.0, 0.5, 0.66] },
  },
  // tracked armor: the hull of a main battle tank (the turret, tracks and wheels are built separately)
  tankHull: {
    top: [[0, 1.22], [0.025, 1.38], [0.07, 1.46], [0.78, 1.46], [0.87, 1.36], [0.96, 1.08], [1, 0.9]],
    belt: [[0, 1.16], [0.04, 1.3], [0.8, 1.34], [0.92, 1.12], [1, 0.86]],
    hw: [[0, 0.97], [0.02, 1.0], [0.98, 1.0], [1, 0.96]],
    tw: [[0, 0.93], [0.5, 0.94], [1, 0.9]],
    sill: 0.56, rearY: 0.62, frontY: 0.56, nose: 0.05, tail: 0.04, crownRoof: 0.004, crownHood: 0.004,
    win: { side: [-1, -0.99], ws: [-1, -0.99], rw: null }, pillars: [], door: [0.62, 0.78], roofU: 0.45,
    noDoorCut: true, noSeams: true, noMirrors: true, noInterior: true, noArches: true, hideRider: true,
    seat: [0.0, 0.95, 0.85], rim: 'steel', face: { head: [0.72, 0.94, 0.62, 0.84], tail: [0.8, 1.0, 0.55, 0.74] },
  },
  ifvHull: {
    top: [[0, 2.05], [0.02, 2.18], [0.05, 2.22], [0.74, 2.24], [0.82, 2.1], [0.93, 1.55], [1, 1.2]],
    belt: [[0, 1.45], [0.04, 1.55], [0.78, 1.58], [0.9, 1.35], [1, 1.1]],
    hw: [[0, 0.97], [0.02, 1.0], [0.98, 1.0], [1, 0.95]],
    tw: [[0, 0.82], [0.6, 0.84], [1, 0.8]],
    sill: 0.6, rearY: 0.66, frontY: 0.6, nose: 0.05, tail: 0.03, crownRoof: 0.004, crownHood: 0.004,
    win: { side: [-1, -0.99], ws: [-1, -0.99], rw: null }, pillars: [], door: [0.12, 0.3], roofU: 0.45,
    noDoorCut: true, noSeams: true, noMirrors: true, noInterior: true, noArches: true, hideRider: true,
    seat: [0.45, 1.25, 0.82], rim: 'steel', face: { head: [0.74, 0.95, 0.55, 0.8], tail: [0.78, 0.98, 0.5, 0.7] },
  },
  // a box truck: a conventional cab and a tall square body behind it
  boxtruck: {
    top: [[0, 3.58], [0.006, 3.66], [0.015, 3.7], [0.72, 3.7], [0.73, 3.6], [0.742, 3.02], [0.758, 2.94], [0.855, 2.93], [0.874, 2.8], [0.91, 2.02], [0.935, 1.86], [0.985, 1.74], [1, 1.64]],
    belt: [[0, 3.3], [0.72, 3.3], [0.75, 2.0], [0.86, 1.98], [0.93, 1.86], [1, 1.6]],
    hw: [[0, 0.98], [0.01, 1.0], [0.99, 1.0], [1, 0.97]],
    tw: [[0, 0.98], [0.72, 0.98], [0.76, 0.93], [1, 0.9]],
    sill: 0.7, rearY: 0.8, frontY: 0.64, nose: 0.1, tail: 0.03, crownRoof: 0.012, crownHood: 0.02,
    win: { side: [0.765, 0.868], ws: [0.872, 0.914], rw: null }, pillars: [], door: [0.772, 0.864], cargo: [0.005, 0.745],
    seat: [0.42, 1.62, 0.82], rim: 'steel', face: { head: [0.58, 0.9, 0.28, 0.5], grille: [0, 0.5, 0.3, 0.86], bars: 4, frame: 'satin', plate: 0.15, tail: [0.78, 1.25, 0.03, 0.12], plateR: 0.06, rearSplit: true },
  },
};
const NSEC = 17; // points in half a cross-section

// a car body ready to sample: curves plus its dimensions
function prepBody(T) {
  const D = CAR_DESIGNS[T.style];
  const B = { T, D, L: T.L, Wh: T.Wd / 2 };
  B.top = monoCurve(D.top); B.belt = monoCurve(D.belt); B.hwc = monoCurve(D.hw); B.twc = monoCurve(D.tw);
  B.ne = D.nose / T.L; B.nr = D.tail / T.L;
  const R = T.wr + 0.075;
  // axle positions from the rear: two for a car, three or four for the big trucks (T.axles)
  B.wheelZ = T.axles ? T.axles.slice().sort((a, b) => a - b) : [-(T.L / 2 - T.ohR), T.L / 2 - T.ohF];
  B.wzF = B.wheelZ[B.wheelZ.length - 1]; B.wzR = B.wheelZ[0];
  B.bottom = u => {
    const z = (u - 0.5) * T.L;
    let y = u < 0.5 ? lerp(D.rearY, D.sill, smooth01(u / 0.12)) : lerp(D.sill, D.frontY, smooth01((u - 0.88) / 0.12));
    if (!D.noArches) for (const wz of B.wheelZ) { const dz = z - wz; if (Math.abs(dz) < R) y = Math.max(y, T.wr + Math.sqrt(R * R - dz * dz)); }
    return y;
  };
  // plan view: the nose and tail round off to a narrow tip
  B.end = u => {
    if (u > 1 - B.ne) { const t = (u - (1 - B.ne)) / B.ne; return Math.sqrt(Math.max(0.0001, 1 - t * t)); }
    if (u < B.nr) { const t = (B.nr - u) / B.nr; return Math.sqrt(Math.max(0.0001, 1 - t * t)); }
    return 1;
  };
  B.zOf = u => (u - 0.5) * T.L;
  // side scoop on mid-engined cars: the flank dips in just ahead of the rear wheel and fades out forwards
  B.scoop = u => {
    if (!D.intake || u <= D.intake[0] || u >= D.intake[1]) return 0;
    const t = (u - D.intake[0]) / (D.intake[1] - D.intake[0]);
    return (D.scoopD || 0.075) * Math.pow(1 - t, 0.85) * smooth01(t / 0.1);
  };
  return B;
}
// half cross-section at u: NSEC points from the bottom centre, round the left (+x) side, to the top centre.
// index map: 0-1 underside, 2-4 lower corner, 5-6 flank, 7 shoulder, 8 belt ledge, 9-12 side glass (or the hood's edge), 12-14 roof edge, 14-16 roof / hood top
function bodySection(B, u, out) {
  const D = B.D, e = B.end(u);
  const hw = B.Wh * B.hwc(u) * e;
  const yb = B.bottom(u), ys = Math.max(B.belt(u), yb + 0.08);
  const yt = Math.max(B.top(u), ys + 0.02);
  const gh = smooth01((yt - ys - 0.1) / 0.28);
  const tw = lerp(hw * 0.88, B.Wh * B.twc(u) * e, gh);
  const h = ys - yb;
  const rb = Math.min(0.085, h * 0.32, hw * 0.4);
  const bul = 0.014 * e;
  const set = (i, x, y) => { out[i][0] = x; out[i][1] = y; };
  set(0, 0, yb); set(1, hw * 0.55, yb);
  for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k + 1) * Math.PI / 6; set(2 + k, hw - rb + Math.cos(a) * rb, yb + rb + Math.sin(a) * rb); }
  const sc = B.scoop(u);
  set(5, hw + bul - sc * 0.75, yb + rb + (h - rb) * 0.42);
  set(6, hw + bul * 0.5 - sc, yb + rb + (h - rb) * 0.8);
  set(7, hw - 0.01 * e - sc * 0.35, ys - 0.02);
  set(8, hw - 0.035 * e, ys + 0.005);
  const gx0 = hw - (0.05 + 0.02 * gh) * e, gy0 = ys + 0.012;
  const rr = Math.max(0.003, Math.min(lerp(0.035, 0.07, gh), (yt - gy0) * 0.8, tw * 0.45));
  const gx1 = Math.min(tw, gx0), gy1 = Math.max(gy0 + 0.002, yt - rr);
  set(9, gx0, gy0);
  for (let k = 1; k <= 2; k++) { const t = k / 3; set(9 + k, lerp(gx0, gx1, t) + Math.sin(t * Math.PI) * 0.01 * gh * e, lerp(gy0, gy1, t)); }
  set(12, gx1, gy1);
  set(13, gx1 - rr * 0.2929, gy1 + rr * 0.7071);
  set(14, gx1 - rr, gy1 + rr);
  const crown = lerp(D.crownHood || 0.03, D.crownRoof || 0.035, gh) * e;
  set(15, (gx1 - rr) * 0.5, gy1 + rr + crown * 0.75);
  set(16, 0, gy1 + rr + crown);
  return gh;
}
// a point on the body surface: u along the car, j (fractional) round the half-section, mirrored to the right side with side = -1
const _sec = Array.from({ length: NSEC }, () => [0, 0]), _sec2 = Array.from({ length: NSEC }, () => [0, 0]);
function bodyPoint(B, u, j, side, out) {
  bodySection(B, u, _sec);
  const j0 = clamp(Math.floor(j), 0, NSEC - 2), f = clamp(j - j0, 0, 1);
  out[0] = side * lerp(_sec[j0][0], _sec[j0 + 1][0], f);
  out[1] = lerp(_sec[j0][1], _sec[j0 + 1][1], f);
  out[2] = B.zOf(u);
  return out;
}
// surface point pushed out along the surface normal by `off`
const _bp0 = [0, 0, 0], _bp1 = [0, 0, 0], _bp2 = [0, 0, 0], _bp3 = [0, 0, 0], _bp4 = [0, 0, 0];
function bodyPointOut(B, u, j, side, off, out) {
  bodyPoint(B, u, j, side, out);
  const du = 0.004, dj = 0.08;
  bodyPoint(B, Math.min(1, u + du), j, side, _bp1); bodyPoint(B, Math.max(0, u - du), j, side, _bp2);
  bodyPoint(B, u, Math.min(NSEC - 1, j + dj), side, _bp3); bodyPoint(B, u, Math.max(0, j - dj), side, _bp4);
  const ax = _bp1[0] - _bp2[0], ay = _bp1[1] - _bp2[1], az = _bp1[2] - _bp2[2];
  const bx = _bp3[0] - _bp4[0], by = _bp3[1] - _bp4[1], bz = _bp3[2] - _bp4[2];
  // left side: j × u points outward; the mirrored side flips
  let nx = (by * az - bz * ay) * side, ny = (bz * ax - bx * az) * side, nz = (bx * ay - by * ax) * side;
  const l = Math.hypot(nx, ny, nz);
  if (l < 1e-9) { nx = side; ny = 0; nz = 0; } else { nx /= l; ny /= l; nz /= l; }
  out[0] += nx * off; out[1] += ny * off; out[2] += nz * off;
  out[3] = nx; out[4] = ny; out[5] = nz;
  return out;
}

// indexed geometry under construction (smooth shading wherever vertices are shared)
class IdxGeo {
  constructor() { this.p = []; this.c = []; this.i = []; }
  v(x, y, z, col) { this.p.push(x, y, z); this.c.push(col ? col.r : 1, col ? col.g : 1, col ? col.b : 1); return this.p.length / 3 - 1; }
  tri(a, b, c) { this.i.push(a, b, c); }
  // flat-shaded triangles from a GeoBuilder (each gets its own vertices)
  addFlat(gb) {
    const base = this.p.length / 3;
    for (let k = 0; k < gb.p.length; k++) this.p.push(gb.p[k]);
    for (let k = 0; k < gb.c.length; k++) this.c.push(gb.c[k]);
    for (let k = 0; k < gb.p.length / 3; k++) this.i.push(base + k);
  }
  // another indexed geometry (smooth parts like mirrors)
  addGeo(g, col, m) {
    const gg = g.index ? g : g;
    const base = this.p.length / 3, pos = gg.attributes.position;
    for (let k = 0; k < pos.count; k++) { _v3.fromBufferAttribute(pos, k); if (m) _v3.applyMatrix4(m); this.p.push(_v3.x, _v3.y, _v3.z); this.c.push(col.r, col.g, col.b); }
    if (gg.index) for (let k = 0; k < gg.index.count; k++) this.i.push(base + gg.index.getX(k));
    else for (let k = 0; k < pos.count; k++) this.i.push(base + k);
  }
  get count() { return this.i.length; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

// ---------- the model ----------
// far = the plain version used for cars in the distance (high quality only)
function buildCarModel(typeKey, far = false) {
  const key = far ? typeKey + '@far' : typeKey;
  if (CarModels[key]) return CarModels[key];
  if (VTYPES[typeKey].air) return buildAircraftModel(typeKey);
  if (VTYPES[typeKey].bus) return buildBusModel(typeKey);
  if (VTYPES[typeKey].moto) return buildMotoModel(typeKey);
  if (VTYPES[typeKey].boat) return buildBoatModel(typeKey);
  const T = VTYPES[typeKey], B = prepBody(T), D = B.D, L = T.L, Wh = T.Wd / 2;
  const hiQ = !far && Save.d.settings.quality === 'high';
  const white = C(0xffffff), dark = C(0x16171a), black = C(0x0a0b0c), chrome = C(0xc9ced4), rubber = C(0x111213), satin = C(0x2a2c30);
  const police = !!T.police, ems = !!T.ems;
  // ---- where the rings go: an even spread, plus every feature line, plus extra rings round the nose and tail ----
  const us = new Set();
  const N = hiQ ? 46 : 28;
  for (let k = 0; k <= N; k++) us.add(+(k / N).toFixed(5));
  const feat = [D.win.side, D.win.ws, D.win.rw, D.door, D.rearDoor, D.intake, D.cargo, D.bed].filter(Boolean).flat();
  for (const p of D.pillars) feat.push(p - 0.011, p + 0.011);
  for (const f of feat) us.add(+f.toFixed(5));
  if (D.intake) for (const t of [0.03, 0.07, 0.13, 0.22, 0.34, 0.5, 0.7]) us.add(+lerp(D.intake[0], D.intake[1], t).toFixed(5));
  for (const wz of B.wheelZ) { const R = T.wr + 0.075; for (const k of [-1, -0.7, -0.35, 0, 0.35, 0.7, 1]) us.add(+((wz + k * R) / L + 0.5).toFixed(5)); }
  const ends = hiQ ? 7 : 4;
  for (let k = 1; k <= ends; k++) { const s = Math.sin(k / ends * Math.PI / 2); us.add(+(1 - B.ne + B.ne * s).toFixed(5)); us.add(+(B.nr - B.nr * s).toFixed(5)); }
  const U = [...us].filter(u => u >= 0 && u <= 1).sort((a, b) => a - b).filter((u, i, a) => i === 0 || u - a[i - 1] > 0.0015);
  const K = U.length, RING = NSEC * 2 - 2;
  // ---- vertices ----
  const ring = [], gh = [];
  for (let k = 0; k < K; k++) {
    const sec = Array.from({ length: NSEC }, () => [0, 0]);
    gh.push(bodySection(B, U[k], sec));
    const z = B.zOf(U[k]), r = [];
    for (let j = 0; j < NSEC; j++) r.push([sec[j][0], sec[j][1], z]);
    for (let j = NSEC - 2; j >= 1; j--) r.push([-sec[j][0], sec[j][1], z]);
    ring.push(r);
  }
  // ---- what each face is: paint, glass or dark trim; and whether it belongs to the driver's door ----
  const inR = (u, r) => r && u > r[0] && u < r[1];
  const W = D.win;
  const classify = (u, j, side, g) => {
    if (j <= 1) return 'dark';
    if (D.bed && j >= 12 && inR(u, D.bed)) return 'dark';
    const sideWin = g > 0.45 && inR(u, W.side) && !inR(u, D.cargo);
    if (sideWin && j === 8) return 'dark';
    if (sideWin && j >= 9 && j <= 11) { for (const p of D.pillars) if (Math.abs(u - p) < 0.011) return 'dark'; return 'glass'; }
    if (j >= 13 && (inR(u, W.ws) || inR(u, W.rw))) return 'glass';
    // black-and-white: the doors and the roof are white, the fenders, quarters, bonnet and boot black
    if (T.twoTone && j >= 2) {
      const d0 = D.rearDoor ? D.rearDoor[0] : D.door[0];
      const inDoors = u > d0 - 0.003 && u < D.door[1] + 0.003;
      const hood = u > W.ws[1] + 0.004, boot = W.rw ? u < W.rw[0] - 0.004 : u < (D.bed ? D.bed[1] : W.side[0]) - 0.004;
      if (!inDoors && (j <= 8 || hood || boot)) return 'paintK';
    }
    return 'paint';
  };
  const isDoor = (u, j, side) => !D.noDoorCut && side > 0 && j >= 2 && j <= 11 && u > D.door[0] && u < D.door[1];
  const geo = { paint: [new IdxGeo(), new IdxGeo()], paintK: [new IdxGeo(), new IdxGeo()], glass: [new IdxGeo(), new IdxGeo()], dark: [new IdxGeo(), new IdxGeo()] };
  // each bucket gets its own copy of the ring vertices it touches
  const vmap = { paint: [new Map(), new Map()], paintK: [new Map(), new Map()], glass: [new Map(), new Map()], dark: [new Map(), new Map()] };
  const vid = (kind, d, k, r) => {
    const m = vmap[kind][d], key = k * RING + r;
    let id = m.get(key);
    if (id === undefined) { const p = ring[k][r]; id = geo[kind][d].v(p[0], p[1], p[2], kind === 'dark' ? dark : white); m.set(key, id); }
    return id;
  };
  // (the windscreen's vertices, with where each sits in the rings: the dirt's wiper sweep needs them)
  const wsV = new Map();
  for (let k = 0; k < K - 1; k++) {
    const um = (U[k] + U[k + 1]) / 2, g = (gh[k] + gh[k + 1]) / 2;
    for (let r = 0; r < RING; r++) {
      const r1 = (r + 1) % RING;
      const side = r < NSEC - 1 ? 1 : -1, j = side > 0 ? r : RING - 1 - r;
      const kind = classify(um, j, side, g), d = isDoor(um, j, side) ? 1 : 0;
      const a = vid(kind, d, k, r), b = vid(kind, d, k, r1), c = vid(kind, d, k + 1, r1), e = vid(kind, d, k + 1, r);
      geo[kind][d].tri(a, b, c); geo[kind][d].tri(a, c, e);
      if (kind === 'glass' && d === 0 && j >= 13 && inR(um, W.ws)) { wsV.set(a, [k, r]); wsV.set(b, [k, r1]); wsV.set(c, [k + 1, r1]); wsV.set(e, [k + 1, r]); }
    }
  }
  // close the nose and tail
  for (const [k, sgn] of [[K - 1, 1], [0, -1]]) {
    const rr = ring[k]; let cy = 0; for (const p of rr) cy += p[1]; cy /= rr.length;
    const G = geo.paint[0], ci = G.v(0, cy, rr[0][2], white), ids = rr.map(p => G.v(p[0], p[1], p[2], white));
    for (let r = 0; r < RING; r++) { const r1 = (r + 1) % RING; if (sgn > 0) G.tri(ci, ids[r], ids[r1]); else G.tri(ci, ids[r1], ids[r]); }
  }
  // ---- trim details (non-door part, then the door's own) ----
  const trim = new GeoBuilder(), trimDoor = new GeoBuilder(), lit = new GeoBuilder();
  const lightParts = {};
  const P = [0, 0, 0, 0, 0, 0];
  // two triangles that keep each corner's own surface normal (smooth lenses); winding follows the surface
  const quadN = (gb, q0, q1, q2, q3, col) => {
    const ax = q2[0] - q0[0], ay = q2[1] - q0[1], az = q2[2] - q0[2], bx = q3[0] - q1[0], by = q3[1] - q1[1], bz = q3[2] - q1[2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const put = q => { gb.p.push(q[0], q[1], q[2]); gb.n.push(q[3], q[4], q[5]); gb.c.push(col.r, col.g, col.b); gb.u.push(0, 0); };
    if (nx * (q0[3] + q2[3]) + ny * (q0[4] + q2[4]) + nz * (q0[5] + q2[5]) < 0) { put(q0); put(q2); put(q1); put(q0); put(q3); put(q2); }
    else { put(q0); put(q1); put(q2); put(q0); put(q2); put(q3); }
  };
  const gridQuads = (gb, grid, col) => {
    for (let a = 0; a < grid.length - 1; a++) for (let b = 0; b < grid[0].length - 1; b++) quadN(gb, grid[a][b], grid[a][b + 1], grid[a + 1][b + 1], grid[a + 1][b], col);
  };
  // a patch hugging the body: u0..u1 along, j0..j1 round the section (j0b..j1b at u1 for tapering shapes), lifted `off`
  const patch = (gb, u0, u1, j0, j1, off, col, side, j0b = j0, j1b = j1) => {
    const nu = Math.max(2, Math.ceil(Math.abs(u1 - u0) * L / (hiQ ? 0.05 : 0.09)) + 1);
    const nj = Math.max(2, Math.ceil(Math.max(Math.abs(j1 - j0), Math.abs(j1b - j0b)) * (hiQ ? 1.5 : 1)) + 1);
    const grid = [];
    for (let a = 0; a < nu; a++) {
      const s = a / (nu - 1), u = lerp(u0, u1, s), ja = lerp(j0, j0b, s), jb = lerp(j1, j1b, s), row = [];
      for (let b = 0; b < nj; b++) { bodyPointOut(B, u, lerp(ja, jb, b / (nj - 1)), side, off, P); row.push(P.slice()); }
      grid.push(row);
    }
    gridQuads(gb, grid, col);
  };
  // ---- nose and tail features ----
  // shapes are [w0, w1, f0, f1, g0, g1]: w runs across the face from the centre line (0) to the corner (1) and on past 1
  // round onto the side (in nose/tail depths); f0..f1 is the height up the face (0 bumper bottom, 1 shoulder line) at the
  // inner end and g0..g1 at the outer end, so shapes can taper and sweep
  const tOfW = w => w <= 1 ? 1 - Math.sqrt(Math.max(0, 1 - w * w)) : w;
  const pOfW = w => w <= 1 ? Math.asin(Math.max(0, Math.min(1, w))) / (Math.PI / 2) : w;
  const wOfP = p => p <= 1 ? Math.sin(p * Math.PI / 2) : p;
  const uOfP = (p, front) => { const t = tOfW(wOfP(p)); return front ? 1 - t * B.ne : t * B.nr; };
  const plan = u => [B.Wh * B.hwc(u) * B.end(u), B.zOf(u)];
  const faceY = u => { bodySection(B, u, _sec2); return [_sec2[1][1], _sec2[8][1]]; };
  const jAt = (u, f) => {
    bodySection(B, u, _sec2);
    const y = lerp(_sec2[1][1], _sec2[8][1], f);
    for (let j = 1; j < NSEC - 1; j++) { const a = _sec2[j][1], b = _sec2[j + 1][1]; if (y <= b && b > a) return j + clamp((y - a) / (b - a), 0, 1); }
    return NSEC - 1.001;
  };
  const dSdP = (p, front) => { const e = 0.004, A = plan(uOfP(p, front)), Q = plan(uOfP(p + e, front)); return Math.max(0.02, Math.hypot(Q[0] - A[0], Q[1] - A[1]) / e); };
  // one side of a shape on the nose (front) or tail; sub = [a0, a1, b0, b1] picks part of it (fractions along and up), grow widens it all round (m)
  const facePatch = (gb, spec, front, off, col, side, sub, grow = 0) => {
    let [w0, w1, f0, f1] = spec, g0 = spec[4] ?? f0, g1 = spec[5] ?? f1;
    let p0 = pOfW(w0), p1 = pOfW(w1);
    if (grow) {
      if (p0 > 0) p0 = Math.max(0, p0 - grow / dSdP(p0, front));
      p1 += grow / dSdP(p1, front);
      const h0 = faceY(uOfP(p0, front)), h1 = faceY(uOfP(p1, front));
      const d0 = grow / Math.max(0.12, h0[1] - h0[0]), d1 = grow / Math.max(0.12, h1[1] - h1[0]);
      f0 -= d0; f1 += d0; g0 -= d1; g1 += d1;
    }
    const [a0, a1, b0, b1] = sub || [0, 1, 0, 1];
    const pa = lerp(p0, p1, a0), pb = lerp(p0, p1, a1);
    let arc = 0, prev = plan(uOfP(pa, front));
    for (let k = 1; k <= 16; k++) { const q = plan(uOfP(lerp(pa, pb, k / 16), front)); arc += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
    const ang = Math.abs(Math.min(pb, 1) - Math.min(pa, 1));
    const nu = clamp(Math.max(Math.ceil(arc / (hiQ ? 0.04 : 0.08)), Math.ceil(ang * (hiQ ? 12 : 6))) + 1, 2, 40);
    const rows = [];
    let dj = 0;
    for (let a = 0; a < nu; a++) {
      const s = a / (nu - 1), u = uOfP(lerp(pa, pb, s), front), A = lerp(a0, a1, s);
      const lo = lerp(f0, g0, A), hi = lerp(f1, g1, A);
      const ja = jAt(u, lerp(lo, hi, b0)), jb = jAt(u, lerp(lo, hi, b1));
      rows.push([u, ja, jb]); dj = Math.max(dj, Math.abs(jb - ja));
    }
    const nj = clamp(Math.ceil(dj * (hiQ ? 2 : 1)) + 1, 2, 10);
    const grid = rows.map(([u, ja, jb], a) => {
      const row = [];
      for (let b = 0; b < nj; b++) { bodyPointOut(B, u, lerp(ja, jb, b / (nj - 1)), side, off, P); if (a === 0 && pa === 0) P[0] = 0; row.push(P.slice()); }
      return row;
    });
    gridQuads(gb, grid, col);
  };
  const faceBoth = (gb, spec, front, off, col, sub, grow) => { facePatch(gb, spec, front, off, col, 1, sub, grow); facePatch(gb, spec, front, off, col, -1, sub, grow); };
  const lamp = (name, spec, front, col, sub, off = 0.011) => {
    for (const s of [1, -1]) {
      const st = lit.p.length / 3;
      facePatch(lit, spec, front, off, col, s, sub);
      const nm = typeof name === 'function' ? name(s) : name;
      (lightParts[nm] = lightParts[nm] || []).push([st, lit.p.length / 3]);
    }
  };
  const indName = s => (s > 0 ? 'indL' : 'indR');
  const FC = D.face;
  // number plates: 0.5 m by 0.12 m, centred at height fraction fc
  const plateSpec = (front, fc) => {
    const u = front ? 0.9995 : 0.0005, [y0, y1] = faceY(u), fh = Math.max(0.1, y1 - y0), yc = lerp(y0, y1, fc);
    return [0, 0.25 / (B.Wh * B.hwc(u)), (yc - 0.06 - y0) / fh, (yc + 0.06 - y0) / fh];
  };
  const plate = (front, fc) => { const ps = plateSpec(front, fc); faceBoth(trim, ps, front, 0.008, black, null, 0.01); faceBoth(trim, ps, front, 0.011, C(0xe9e7df)); };
  // front: grille with its surround and bars, intakes, headlights (main beam, running-light strip, indicator), plate
  const frameC = police ? satin : FC.frame === 'satin' ? satin : chrome;
  if (FC.grille) {
    faceBoth(trim, FC.grille, true, 0.006, frameC, null, 0.022);
    faceBoth(trim, FC.grille, true, 0.009, black);
    for (let k = 1; k <= (FC.bars || 0); k++) { const b = k / (FC.bars + 1); faceBoth(trim, FC.grille, true, 0.012, frameC, [0, 0.985, b - 0.035, b + 0.035]); }
  }
  for (const k of ['intake', 'intake2']) if (FC[k]) faceBoth(trim, FC[k], true, 0.007, black);
  if (FC.lip) faceBoth(trim, FC.lip, true, 0.008, C(0x141516));
  {
    const drl = FC.drl || 'top', lo = drl === 'bottom' ? 0.26 : 0, hi = drl === 'top' ? 0.74 : 1;
    faceBoth(trim, FC.head, true, 0.006, black, null, 0.012);
    lamp('head', FC.head, true, C(0xfff4d6), [0, 0.78, lo, hi]);
    lamp(indName, FC.head, true, C(0xffa020), [0.78, 1, lo, hi]);
    if (drl === 'top') lamp('drl', FC.head, true, C(0xffffff), [0, 1, 0.74, 1], 0.012);
    if (drl === 'bottom') lamp('drl', FC.head, true, C(0xffffff), [0, 1, 0, 0.26], 0.012);
  }
  if (FC.head2) { faceBoth(trim, FC.head2, true, 0.006, black, null, 0.012); lamp('head', FC.head2, true, C(0xfff4d6)); }
  if (FC.fog) { faceBoth(trim, FC.fog, true, 0.006, black, null, 0.01); lamp('drl', FC.fog, true, C(0xffffff)); }
  if (FC.plate != null) plate(true, FC.plate);
  // rear: light clusters (tail, indicator, reversing light), an optional light bar between them, plate, diffuser, rear-door glass
  faceBoth(trim, FC.tail, false, 0.006, black, null, 0.012);
  lamp('tail', FC.tail, false, C(0xe0261a), [0, 1, 0.36, 1]);
  lamp(indName, FC.tail, false, C(0xffa020), [0.45, 1, 0, 0.36]);
  lamp('rev', FC.tail, false, C(0xf2f2f2), [0, 0.45, 0, 0.36]);
  if (FC.tailBar) { faceBoth(trim, FC.tailBar, false, 0.006, black, null, 0.008); lamp('tail', FC.tailBar, false, C(0xe0261a)); }
  if (FC.plateR != null) plate(false, FC.plateR);
  if (FC.diff) { faceBoth(trim, FC.diff, false, 0.007, black); if (hiQ) for (let k = 1; k <= 3; k++) faceBoth(trim, FC.diff, false, 0.011, satin, [k / 4 - 0.012, k / 4 + 0.012, 0.1, 1]); }
  if (FC.rearGlass) faceBoth(trim, FC.rearGlass, false, 0.007, C(0x0d1116));
  if (FC.rearSplit) faceBoth(trim, [0, 0.008, 0.08, 2.4], false, 0.004, black);
  if (FC.rearVent) { faceBoth(trim, FC.rearVent, false, 0.007, black); for (let k = 1; k <= 3; k++) faceBoth(trim, FC.rearVent, false, 0.01, satin, [0, 0.985, k / 4 - 0.03, k / 4 + 0.03]); }
  // panel gaps: the bonnet's edges, and the boot lid on cars with one
  // thin dark lines (about 8 mm): a seam across the car at u from section index j0 to j1, or a line along it at index j
  const seam = (gb, u, j0, j1, s, wd = 0.008) => { const du = wd / 2 / L; patch(gb, u - du, u + du, j0, j1, 0.003, black, s); };
  const jStep = (u, j) => { bodySection(B, u, _sec2); const a = _sec2[Math.floor(j)], b = _sec2[Math.floor(j) + 1]; return Math.max(0.01, Math.hypot(b[0] - a[0], b[1] - a[1])); };
  const lineU = (u0, u1, j, s, wd = 0.008) => { const dj = wd / 2 / jStep((u0 + u1) / 2, j); patch(trim, u0, u1, j - dj, j + dj, 0.003, black, s); };
  if (!D.noSeams) {
    const jE = 14.18, hu1 = 1 - B.ne * 0.45;
    for (const s of [1, -1]) {
      lineU(W.ws[1] + 0.006, hu1, jE, s);
      seam(trim, hu1, jE, NSEC - 1, s);
      if (D.trunk && W.rw) {
        const tu0 = B.nr * 0.55;
        lineU(tu0, W.rw[0] - 0.006, jE, s);
        seam(trim, tu0, jE, NSEC - 1, s);
      }
    }
  }
  // sides: rocker panels, door seams and handles, intakes
  const uW0 = B.wzR / L + 0.5 + (T.wr + 0.08) / L, uW1 = B.wzF / L + 0.5 - (T.wr + 0.08) / L;
  for (const s of [1, -1]) {
    if (D.skirt) patch(trim, uW0, uW1, 2.2, 3.4, 0.006, black, s);
    // the scoop's dark mouth: tall at the rear, narrowing forwards
    if (D.intake) patch(trim, D.intake[0] + 0.003, lerp(D.intake[0], D.intake[1], 0.64), 4.3, 6.9, 0.003, black, s, 5.45, 6.45);
  }
  if (!D.noSeams) for (const s of [1, -1]) {
    const gbD = s > 0 ? trimDoor : trim;
    seam(gbD, D.door[0] + 0.002, 2.6, 8.2, s); seam(gbD, D.door[1] - 0.002, 2.6, 8.2, s);
    patch(gbD, D.door[0] + 0.03, D.door[0] + 0.06, 7.1, 7.5, 0.008, satin, s);
    if (D.rearDoor) { seam(trim, D.rearDoor[0] + 0.002, 2.6, 8.2, s); patch(trim, D.rearDoor[0] + 0.03, D.rearDoor[0] + 0.06, 7.1, 7.5, 0.008, satin, s); }
  }
  // wheel arch liners: dark wells behind the tyres so you can't see through the arches
  // (in slices that follow the arch, kept under the bonnet and wings so none of it shows through low bodywork)
  if (!D.noArches) for (const wz of B.wheelZ) {
    const R = T.wr + 0.075, n = 6;
    for (let k = 0; k < n; k++) {
      const z0 = wz - R + 2 * R * k / n, z1 = wz - R + 2 * R * (k + 1) / n, dz = Math.min(Math.abs(z0 - wz), Math.abs(z1 - wz), (k === n / 2 - 1 || k === n / 2) ? 0 : 9);
      let lid = 9;
      for (let q = 0; q <= 3; q++) { const u = (lerp(z0, z1, q / 3)) / L + 0.5; lid = Math.min(lid, B.belt(u) - 0.05, B.top(u) - 0.06); }
      const y1 = Math.min(T.wr + Math.sqrt(Math.max(0, R * R - dz * dz)) + 0.05, lid);
      if (y1 > 0.2) trim.box(-Wh + 0.3, Wh - 0.3, 0.12, y1, z0, z1, black, true);
    }
  }
  // underside
  trim.box(-Wh * 0.82, Wh * 0.82, Math.max(0.16, D.sill - 0.4), D.sill + 0.02, B.wzR + 0.35, B.wzF - 0.35, black, true);
  // ---- paint add-ons: mirrors, scoop, wing, rails ----
  const extra = new IdxGeo(), extraDark = new IdxGeo();
  {
    const um = D.win.ws[1] - 0.03 * (4.6 / L);
    if (!D.noMirrors) for (const s of [1, -1]) {
      bodyPointOut(B, um, 8.4, s, 0, P);
      // a wide, shallow pod on a short arm, its glass facing back
      const mx = P[0] + s * 0.17, my = P[1] + 0.085, mz = P[2] - 0.03;
      const hous = new THREE.SphereGeometry(1, hiQ ? 14 : 9, hiQ ? 9 : 6);
      extra.addGeo(hous, white, M4(mx, my, mz, 0, 0, 0, 0.115, 0.068, 0.06));
      extraDark.addGeo(new THREE.BoxGeometry(0.13, 0.03, 0.07), dark, M4(P[0] + s * 0.05, P[1] + 0.045, mz + 0.01, 0, 0, s * 0.3));
      extraDark.addGeo(new THREE.CircleGeometry(1, 16), C(0x1d2228), M4(mx, my, mz - 0.059, 0, Math.PI, 0, 0.1, 0.055, 1));
    }
    if (D.scoop) { const y = B.top(0.82); extra.addGeo(new THREE.SphereGeometry(1, 12, 6, 0, TAU, 0, Math.PI / 2), white, M4(0, y - 0.01, B.zOf(0.82), 0, 0, 0, 0.28, 0.07, 0.42)); extraDark.addGeo(new THREE.BoxGeometry(0.34, 0.04, 0.02), black, M4(0, y + 0.025, B.zOf(0.82) + 0.4)); }
    if (D.wing) {
      const u = 0.06, y = B.top(u) + 0.2, z = B.zOf(u);
      // a body-coloured blade (elliptic section) with dark end plates and struts
      extra.addGeo(new THREE.CylinderGeometry(1, 1, 1, hiQ ? 14 : 8).rotateZ(Math.PI / 2), white, M4(0, y, z, 0.1, 0, 0, T.Wd * 0.86, 0.024, 0.16));
      for (const s of [1, -1]) {
        extraDark.addGeo(new THREE.BoxGeometry(0.014, 0.13, 0.36), C(0x15161a), M4(s * T.Wd * 0.43, y - 0.02, z));
        extraDark.addGeo(new THREE.BoxGeometry(0.025, 0.2, 0.1), C(0x15161a), M4(s * T.Wd * 0.26, y - 0.11, z + 0.02));
      }
    }
    if (D.rails && !police) for (const s of [1, -1]) { const tw = B.Wh * B.twc(0.35) * 0.82, y = B.top(0.35) + 0.05; extraDark.addGeo(new THREE.BoxGeometry(0.04, 0.04, L * 0.42), satin, M4(s * tw, y, B.zOf(0.33))); }
    if (D.vent) for (const s of [-1, 1]) { const y = B.top(0.27) + 0.005; extraDark.addGeo(new THREE.BoxGeometry(0.22, 0.03, 0.5), black, M4(s * 0.32, y, B.zOf(0.27))); }
    // a design's own pieces (body-coloured on extra, dark on extraDark)
    if (D.addons) D.addons({ extra, extraDark, B, L, white, black, chrome, satin, hiQ });
    // exhaust tips: [w, f, radius, count, spacing], short polished tubes standing out of the rear face
    if (FC.exh) {
      const [w, f, r, n = 1, gap = 0.11] = FC.exh, seg = hiQ ? 16 : 10;
      const tube = new THREE.CylinderGeometry(r, r * 0.94, 0.12, seg, 1, true).rotateX(Math.PI / 2);
      const inner = new THREE.CircleGeometry(r * 0.86, seg).rotateY(Math.PI);
      const lip = new THREE.RingGeometry(r * 0.84, r, seg).rotateY(Math.PI);
      for (const s of (w === 0 ? [0] : [1, -1])) for (let k = 0; k < n; k++) {
        const x0 = (w === 0 ? 0 : s * w * B.Wh * B.hwc(0.01)) + (k - (n - 1) / 2) * gap;
        // where this x meets the tail, at the requested height; the tube stands 3.5 cm proud
        const u = Math.max(0.0005, tOfW(Math.min(0.999, Math.abs(x0) / (B.Wh * B.hwc(0.01)))) * B.nr), y = lerp(...faceY(u), f), z = B.zOf(u);
        extraDark.addGeo(tube, chrome, M4(x0, y, z + 0.025));
        extraDark.addGeo(lip, chrome, M4(x0, y, z - 0.035));
        extraDark.addGeo(inner, C(0x050506), M4(x0, y, z - 0.02));
      }
    }
    // ---- police kit on the marked units: a push bumper, the A-pillar spotlight, antennas on the roof ----
    const bx = (gIdx, x0, x1, y0, y1, z0, z1, col) => gIdx.addGeo(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), col, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
    const cy = (gIdx, x, y0, y1, z, r, col, seg = 8, rx = 0, rz = 0) => gIdx.addGeo(new THREE.CylinderGeometry(r, r, y1 - y0, seg), col, M4(x, (y0 + y1) / 2, z, rx, 0, rz));
    const marked = police && !T.unmarked;
    if (marked && ['sedan', 'ssedan', 'suv', 'pickup'].includes(T.style)) {
      const y0 = D.frontY + 0.05, y1 = Math.min(B.belt(0.995) + 0.1, y0 + 0.66), zf = L / 2 + 0.07;
      for (const s of [1, -1]) { bx(extraDark, s * 0.36 - 0.03, s * 0.36 + 0.03, y0, y1, zf - 0.03, zf + 0.03, black); bx(extraDark, s * 0.36 - 0.025, s * 0.36 + 0.025, y0 + 0.08, y0 + 0.13, zf - 0.2, zf - 0.02, black); }
      for (const y of [y0 + 0.2, y1 - 0.04]) bx(extraDark, -0.4, 0.4, y - 0.035, y + 0.035, zf - 0.025, zf + 0.025, black);
      bx(extraDark, -0.39, 0.39, y0 + 0.24, y1 - 0.08, zf + 0.0, zf + 0.012, C(0x1a1b1d));
    }
    if (marked && ['sedan', 'ssedan', 'suv', 'pickup', 'van'].includes(T.style)) {
      const um = D.win.ws[1] - 0.012 * (4.6 / L);
      bodyPointOut(B, um, 8.5, 1, 0, P);
      const sx = P[0] + 0.07, sy = P[1] + 0.2, sz = P[2] + 0.02;
      cy(extraDark, sx, sy - 0.16, sy, sz - 0.02, 0.012, chrome, 6);
      extraDark.addGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.17, 12).rotateX(Math.PI / 2), C(0x2a2c30), M4(sx, sy + 0.04, sz));
      extraDark.addGeo(new THREE.CircleGeometry(0.06, 12), C(0xe8e6dc), M4(sx, sy + 0.04, sz + 0.087));
      const ru = W.rw ? W.rw[1] - 0.03 : D.win.side[0] + 0.04, ry = B.top(ru);
      for (const [ax, h] of [[0.32, 0.62], [-0.18, 0.42]]) cy(extraDark, ax, ry, ry + h, B.zOf(ru), 0.006, black, 5);
    }
    if (D.armorRibs) {
      // a roof hatch ring, a heavy front bumper with a ram plate, side steps, roof rails, a winch
      const ry = B.top(0.35);
      cy(extra, 0, ry - 0.02, ry + 0.12, B.zOf(0.36), 0.46, white, 18);
      bx(extra, -0.44, 0.44, ry + 0.12, ry + 0.17, B.zOf(0.36) - 0.12, B.zOf(0.36) + 0.4, white);
      bx(extraDark, -1.22, 1.22, 0.62, 0.98, L / 2 - 0.02, L / 2 + 0.2, black);
      bx(extraDark, -0.5, 0.5, 0.7, 0.92, L / 2 + 0.2, L / 2 + 0.3, C(0x2a2c30));
      for (const s of [1, -1]) {
        bx(extraDark, s * (Wh - 0.02) - 0.14, s * (Wh - 0.02) + 0.14, 0.5, 0.56, B.zOf(D.door[0]), B.zOf(D.door[1]), black);
        bx(extraDark, s * 0.9 - 0.025, s * 0.9 + 0.025, ry + 0.04, ry + 0.09, B.zOf(0.06), B.zOf(0.58), black);
        for (const u of [0.08, 0.32, 0.56]) bx(extraDark, s * 0.9 - 0.025, s * 0.9 + 0.025, ry - 0.01, ry + 0.06, B.zOf(u) - 0.025, B.zOf(u) + 0.025, black);
        // thick little windows down the armored body (two each side), and the gun ports under them
        for (const u of [0.17, 0.36]) { bodyPointOut(B, u, 7.4, s, 0.004, P); extraDark.addGeo(new THREE.BoxGeometry(0.02, 0.28, 0.42), C(0x0d1116), M4(P[0], P[1] + 0.22, P[2])); extraDark.addGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 10).rotateZ(Math.PI / 2), C(0x0a0a0b), M4(P[0], P[1] - 0.18, P[2])); }
      }
      cy(extraDark, 0, 0.72, 0.9, L / 2 + 0.32, 0.12, C(0x3a3c40), 10, 0, Math.PI / 2);
    }
    if (T.extras === 'command' || T.extras === 'bomb') {
      const ry = B.top(0.4), zb0 = B.zOf(0.02), zb1 = B.zOf(0.72), grey = C(0x8a8e94);
      // roof: air conditioners, and on the command post a mast with a dish and a light bar
      bx(extra, -0.55, 0.55, ry, ry + 0.3, B.zOf(0.6) - 0.45, B.zOf(0.6) + 0.45, white);
      bx(extra, -0.55, 0.55, ry, ry + 0.3, B.zOf(0.3) - 0.45, B.zOf(0.3) + 0.45, white);
      if (T.extras === 'command') {
        const mz = B.zOf(0.12);
        cy(extraDark, 0.6, ry, ry + 2.6, mz, 0.075, grey, 10); cy(extraDark, 0.6, ry + 2.6, ry + 3.1, mz, 0.05, grey, 8);
        bx(extraDark, 0.1, 1.1, ry + 3.1, ry + 3.16, mz - 0.05, mz + 0.05, grey);
        extraDark.addGeo(new THREE.CylinderGeometry(0.42, 0.3, 0.12, 18).rotateX(-1.1), C(0xe8e8e4), M4(-0.55, ry + 0.75, B.zOf(0.45)));
        cy(extraDark, -0.55, ry, ry + 0.55, B.zOf(0.45), 0.04, grey, 6);
        for (const [ax, az, h] of [[0.9, 0.5, 1.1], [-0.9, 0.55, 0.9], [0.9, 0.2, 0.8], [-0.9, 0.25, 1.3]]) cy(extraDark, ax, ry, ry + h, B.zOf(az), 0.008, black, 5);
        // the awning rolled up along the kerb side, a side door and folding steps, a ladder up the back
        extraDark.addGeo(new THREE.CylinderGeometry(0.1, 0.1, zb1 - zb0 - 1.2, 10).rotateX(Math.PI / 2), C(0x5a6068), M4(-(Wh + 0.08), ry - 0.35, (zb0 + zb1) / 2 + 0.3));
      }
      for (const s of [1, -1]) {
        // equipment lockers between the axles
        const za = B.wzR + T.wr + 0.25, zbb = B.wzF - T.wr - 0.3;
        if (zbb > za) bx(extraDark, s * (Wh - 0.25) - 0.22, s * (Wh - 0.25) + 0.22, 0.42, D.sill + 0.02, za, zbb, C(0x2e3034));
      }
      for (const x of [-0.95, -0.6]) bx(extraDark, x - 0.02, x + 0.02, D.rearY + 0.1, ry - 0.05, -L / 2 - 0.08, -L / 2 - 0.04, grey);
      for (let y = D.rearY + 0.4; y < ry - 0.2; y += 0.35) bx(extraDark, -0.95, -0.6, y - 0.015, y + 0.015, -L / 2 - 0.08, -L / 2 - 0.05, grey);
    }
    if (T.extras === 'garbage') {
      // the rear loader: a tailgate housing out past the back of the body, tall where it meets the body and sloping
      // down to the hopper; the hopper's dark mouth low across the back with a steel lip, the steps and grab rails
      // the crew ride on, and the packer's hydraulic rams up the sides
      const ry = B.top(0.4), steel = C(0x9a9fa6), dk = C(0x16171a), zb = -L / 2, yb = D.rearY + 0.1, back = 1.2, hw = Wh + 0.02;
      const sh = new THREE.Shape();
      sh.moveTo(-(zb + 0.05), yb); sh.lineTo(-(zb - back), yb + 0.12); sh.lineTo(-(zb - back), ry - 1.05);
      sh.lineTo(-(zb - back + 0.25), ry - 0.7); sh.lineTo(-(zb - 0.15), ry - 0.04); sh.lineTo(-(zb + 0.05), ry - 0.02); sh.closePath();
      extra.addGeo(new THREE.ExtrudeGeometry(sh, { depth: hw * 2, bevelEnabled: false, curveSegments: 1 }).rotateY(Math.PI / 2).translate(-hw, 0, 0), white, null);
      const zr = zb - back - 0.012;
      bx(extraDark, -0.98, 0.98, yb + 0.3, yb + 1.05, zr - 0.02, zr, dk);
      bx(extraDark, -1.04, 1.04, yb + 1.05, yb + 1.13, zr - 0.07, zr + 0.01, steel);
      bx(extraDark, -1.04, 1.04, yb + 0.22, yb + 0.3, zr - 0.06, zr + 0.01, steel);
      for (const s of [1, -1]) {
        bx(extraDark, s * 0.9 - 0.28, s * 0.9 + 0.28, yb - 0.12, yb - 0.06, zr - 0.38, zr + 0.02, steel);
        bx(extraDark, s * 1.08 - 0.022, s * 1.08 + 0.022, yb + 0.45, ry - 1.2, zr - 0.06, zr - 0.02, steel);
        bx(extraDark, s * (hw + 0.005) - 0.035, s * (hw + 0.005) + 0.035, yb + 0.35, ry - 0.55, zb - 0.75, zb - 0.68, steel);
        bx(extraDark, s * (hw + 0.01) - 0.02, s * (hw + 0.01) + 0.02, yb + 0.9, ry - 0.3, zb - 0.32, zb - 0.27, C(0x2a2c30));
      }
    }
    if (T.extras === 'engine') {
      // a fire engine: the ladder along the roof on its rack, hose reels and a pump panel, roll-up locker doors
      const ry = B.top(0.4), steel = C(0xc9ced4), alu = C(0xa9aeb4), zl0 = B.zOf(0.04), zl1 = B.zOf(0.9);
      for (const x of [-0.42, 0.42]) bx(extraDark, x - 0.04, x + 0.04, ry + 0.22, ry + 0.3, zl0, zl1, alu);
      for (let z = zl0 + 0.15; z < zl1; z += 0.36) bx(extraDark, -0.42, 0.42, ry + 0.24, ry + 0.27, z - 0.02, z + 0.02, alu);
      for (const u of [0.1, 0.5]) for (const x of [-0.5, 0.5]) bx(extraDark, x - 0.04, x + 0.04, ry, ry + 0.22, B.zOf(u) - 0.04, B.zOf(u) + 0.04, steel);
      bx(extraDark, -0.85, 0.85, ry - 0.02, ry + 0.06, B.zOf(0.06), B.zOf(0.2), C(0x2a2c30));
      for (const s of [1, -1]) {
        // the lockers: bright edges and the slats of the roll-up doors, a step board along the bottom
        const xs = s * (Wh + 0.004), za = B.zOf(0.06), zb = B.zOf(0.7);
        const n = 4, seg = (zb - za) / n;
        for (let k = 0; k < n; k++) {
          const z0 = za + k * seg + 0.06, z1 = z0 + seg - 0.12;
          bx(extraDark, xs - 0.006, xs + 0.006, D.sill + 0.2, ry - 0.55, z0, z1, C(0xb8bcc2));
          for (let y = D.sill + 0.3; y < ry - 0.6; y += 0.09) bx(extraDark, xs - 0.009, xs + 0.009, y - 0.006, y + 0.006, z0 + 0.02, z1 - 0.02, C(0x8a8e94));
        }
        bx(extraDark, xs - 0.004 + s * 0.08, xs + 0.004 + s * 0.08, D.sill - 0.05, D.sill + 0.03, za, zb, steel);
        // the pump panel behind the cab: gauges and outlets
        const zp = B.zOf(0.725);
        bx(extraDark, xs - 0.01, xs + 0.01, D.sill + 0.15, ry - 0.7, zp - 0.3, zp + 0.3, steel);
        for (const [dy, dz] of [[0.5, -0.15], [0.5, 0.15], [0.9, 0]]) extraDark.addGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12).rotateZ(Math.PI / 2), C(0xd8b04a), M4(xs + s * 0.03, D.sill + dy, zp + dz));
      }
      // the hose bed's red-and-white hoses showing over the back
      for (let k = 0; k < 4; k++) bx(extraDark, -0.8 + k * 0.4, -0.45 + k * 0.4, ry - 0.06, ry + 0.08, B.zOf(0.01), B.zOf(0.08), k % 2 ? C(0xf2efe6) : C(0xb3121b));
    }
    // ---- the army's kit ----
    const olive = C(0x3c3f2c), gunC = C(0x1c1d1f), canvas = C(0x6a6a48);
    // a ring mount with a gun shield and a heavy machine gun (or a remote weapon station on the APC)
    const ringGun = (u, rr, shield = true) => {
      const ry = B.top(u), z = B.zOf(u);
      cy(extra, 0, ry - 0.02, ry + 0.1, z, rr, white, 20);
      if (shield) { bx(extra, -0.55, 0.55, ry + 0.1, ry + 0.62, z + rr * 0.6, z + rr * 0.6 + 0.05, white); for (const sx of [-1, 1]) bx(extra, sx * 0.55 - 0.03, sx * 0.55 + 0.02, ry + 0.1, ry + 0.55, z + 0.1, z + rr * 0.6, white); }
      bx(extraDark, -0.09, 0.09, ry + 0.3, ry + 0.48, z - 0.25, z + 0.2, gunC);
      extraDark.addGeo(new THREE.CylinderGeometry(0.035, 0.035, 1.1, 8).rotateX(Math.PI / 2), gunC, M4(0, ry + 0.42, z + 0.75));
      extraDark.addGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 8).rotateX(Math.PI / 2), gunC, M4(0, ry + 0.42, z + 1.2));
      bx(extraDark, -0.02, 0.02, ry + 0.1, ry + 0.32, z - 0.02, z + 0.02, gunC);
      bx(extraDark, 0.1, 0.32, ry + 0.3, ry + 0.45, z - 0.15, z + 0.05, olive);
    };
    const whip = (x, z, y0, h) => cy(extraDark, x, y0, y0 + h, z, 0.01, black, 4);
    if (T.extras === 'mutt') {
      ringGun(0.36, 0.52);
      for (const sx of [0.95, -0.95]) whip(sx, B.zOf(0.05), B.top(0.05) - 0.1, 2.6);
      // a brush guard and tow hooks up front, jerry cans and a pioneer tool rack at the back
      const zf = L / 2 + 0.06;
      bx(extraDark, -1.0, 1.0, 0.55, 0.62, zf - 0.04, zf + 0.04, black);
      for (const sx of [-0.7, 0.7]) { bx(extraDark, sx - 0.06, sx + 0.06, 0.48, 0.62, zf, zf + 0.1, C(0x8a2a1a)); }
      for (const sx of [-0.62, 0.62]) bx(extraDark, sx - 0.17, sx + 0.17, D.rearY + 0.06, D.rearY + 0.5, -L / 2 - 0.12, -L / 2 + 0.02, olive);
      for (const sx of [1, -1]) bx(extraDark, sx * (Wh - 0.02) - 0.03, sx * (Wh - 0.02) + 0.03, 0.55, 0.62, B.zOf(0.24), B.zOf(0.58), black);
    }
    if (T.extras === 'mrap') {
      ringGun(0.33, 0.6);
      for (const sx of [1.0, -1.0]) whip(sx, B.zOf(0.06), B.top(0.06), 2.4);
      // the V under the hull, a spare wheel on the back, steps up to the doors
      const zA = B.wzR + T.wr + 0.15, zB = B.wzF - T.wr - 0.15;
      if (zB > zA) {
        const v0 = D.sill + 0.02, v1 = 0.42, hw2 = Wh * 0.82;
        const prism = new THREE.BufferGeometry();
        const pp = [-hw2, v0, zA, hw2, v0, zA, 0, v1, zA, -hw2, v0, zB, hw2, v0, zB, 0, v1, zB];
        prism.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
        prism.setIndex([0, 1, 2, 3, 5, 4, 0, 5, 3, 0, 2, 5, 1, 5, 2, 1, 4, 5]);
        extraDark.addGeo(prism, C(0x2e3024));
      }
      extraDark.addGeo(new THREE.CylinderGeometry(T.wr * 0.95, T.wr * 0.95, 0.36, 16).rotateX(Math.PI / 2), C(0x161617), M4(0.55, 1.7, -L / 2 - 0.22));
      for (const sx of [1, -1]) bx(extraDark, sx * (Wh + 0.02) - 0.15, sx * (Wh + 0.02) + 0.15, 0.62, 0.68, B.zOf(D.door[0]) + 0.05, B.zOf(D.door[1]) - 0.05, black);
    }
    if (T.extras === 'cargo' || T.extras === 'tanker' || T.extras === 'flatbed') {
      const bz0 = B.zOf(D.bed[0]) + 0.05, bz1 = B.zOf(D.bed[1]) - 0.08, by = B.top(0.3);
      if (T.extras === 'cargo') {
        // a canvas cover on five bows over the bed, the tailgate, a side fuel tank, the exhaust stack
        const cw = Wh - 0.06, ch = 1.45, n = 12;
        const prof = []; for (let k = 0; k <= n; k++) { const a = k / n * Math.PI; prof.push([Math.cos(a) * cw, by + ch * 0.62 + Math.sin(a) * ch * 0.38]); }
        const shape = [[cw, by], ...prof, [-cw, by]];
        const pos = [], idx = [];
        for (const z of [bz0, bz1]) for (const [x, y] of shape) pos.push(x, y, z);
        const m = shape.length;
        for (let k = 0; k < m - 1; k++) idx.push(k, k + 1, m + k + 1, k, m + k + 1, m + k);
        // the end flaps (front and back) as fans
        for (let k = 1; k < m - 1; k++) idx.push(0, k + 1, k, m, m + k, m + k + 1);
        const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cg.setIndex(idx);
        extraDark.addGeo(cg, canvas);
        for (let k = 0; k < 5; k++) { const z = lerp(bz0 + 0.1, bz1 - 0.1, k / 4); for (const [x, y] of prof.filter((_, i) => i % 2 === 0)) bx(extraDark, x - 0.025, x + 0.025, y - 0.025, y + 0.01, z - 0.02, z + 0.02, C(0x5a5a3c)); }
        cy(extraDark, Wh - 0.25, D.sill - 0.4, D.sill + 0.02, B.zOf(0.76) - 0.4, 0.28, C(0x3c3f2c), 12, Math.PI / 2, 0);
      } else if (T.extras === 'tanker') {
        // the tank: a long rounded drum with a walkway, a ladder and the hose reels at the back
        const tr = 0.98, yc = by + tr + 0.05;
        extra.addGeo(new THREE.CylinderGeometry(tr, tr, bz1 - bz0 - 0.2, 24, 1).rotateX(Math.PI / 2).scale(1.12, 1, 1), white, M4(0, yc, (bz0 + bz1) / 2));
        for (const z of [bz0 + 0.1, bz1 - 0.1]) extra.addGeo(new THREE.SphereGeometry(tr, 20, 10, 0, TAU, 0, Math.PI / 2).rotateX(z > 0 ? Math.PI / 2 : -Math.PI / 2).scale(1.12, 1, 0.25), white, M4(0, yc, z));
        bx(extraDark, -0.35, 0.35, yc + tr - 0.02, yc + tr + 0.04, bz0 + 0.3, bz1 - 0.3, C(0x2a2c24));
        for (const z of [bz0 + 1.5, (bz0 + bz1) / 2, bz1 - 1.5]) cy(extraDark, 0, yc + tr, yc + tr + 0.18, z, 0.22, C(0x2a2c24), 12);
        for (const x of [-0.38, -0.12]) bx(extraDark, x - 0.02, x + 0.02, by, yc + tr + 0.05, bz0 - 0.08, bz0 - 0.04, C(0x2a2c24));
        for (let y = by + 0.3; y < yc + tr; y += 0.35) bx(extraDark, -0.38, -0.12, y - 0.015, y + 0.015, bz0 - 0.09, bz0 - 0.05, C(0x2a2c24));
        for (const sx of [0.7, -0.7]) cy(extraDark, sx, by - 0.4, by + 0.15, bz0 - 0.4, 0.3, C(0x1a1b1c), 14, 0, Math.PI / 2);
      }
      // the exhaust stack behind the cab, and a whip antenna
      const cabU = T.extras === 'tanker' ? 0.79 : 0.74;
      cy(extraDark, -Wh + 0.25, 1.6, B.top(0.9) + 0.25, B.zOf(cabU) - 0.1, 0.07, C(0x2a2a2a), 8);
      whip(Wh - 0.2, B.zOf(cabU + 0.02), B.top(0.9), 2.2);
    }
    if (T.extras === 'apc') {
      // a remote weapon station, smoke launchers, the driver's and commander's hatches and periscopes, stowage
      const ry = B.top(0.5);
      bx(extra, -0.42, 0.42, ry, ry + 0.38, B.zOf(0.56) - 0.4, B.zOf(0.56) + 0.4, white);
      bx(extraDark, -0.08, 0.08, ry + 0.25, ry + 0.4, B.zOf(0.56) + 0.3, B.zOf(0.56) + 0.6, gunC);
      extraDark.addGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 8).rotateX(Math.PI / 2), gunC, M4(0, ry + 0.32, B.zOf(0.56) + 1.15));
      bx(extraDark, 0.25, 0.4, ry + 0.38, ry + 0.56, B.zOf(0.56) - 0.1, B.zOf(0.56) + 0.15, C(0x141516));
      for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) extraDark.addGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 8).rotateX(-0.9), olive, M4(sx * (0.45 + k * 0.08), ry + 0.2, B.zOf(0.56) + 0.3));
      for (const [x, u] of [[0.75, 0.8], [-0.3, 0.6], [0.4, 0.3]]) { cy(extra, x, ry - 0.01, ry + 0.06, B.zOf(u), 0.32, white, 16); for (let k = 0; k < 4; k++) { const a = k / 4 * TAU; bx(extraDark, x + Math.cos(a) * 0.36 - 0.05, x + Math.cos(a) * 0.36 + 0.05, ry, ry + 0.09, B.zOf(u) + Math.sin(a) * 0.36 - 0.04, B.zOf(u) + Math.sin(a) * 0.36 + 0.04, C(0x0d1116)); } }
      for (const sx of [1, -1]) { bx(extraDark, sx * (Wh * 0.86) - 0.18, sx * (Wh * 0.86) + 0.18, D.sill + 0.95, D.sill + 1.2, B.zOf(0.12), B.zOf(0.42), olive); bx(extraDark, sx * (Wh * 0.86) - 0.18, sx * (Wh * 0.86) + 0.18, D.sill + 0.95, D.sill + 1.2, B.zOf(0.6), B.zOf(0.78), olive); }
      for (const sx of [0.9, -0.9]) whip(sx, B.zOf(0.06), B.top(0.06), 2.8);
      // the outline of the rear ramp
      for (const [x0, x1, y0, y1] of [[-0.82, -0.78, 0.8, 1.95], [0.78, 0.82, 0.8, 1.95], [-0.82, 0.82, 1.93, 1.97]]) bx(extraDark, x0, x1, y0, y1, -L / 2 - 0.012, -L / 2 + 0.002, black);
    }
    if (T.tracked) trackRun(T, B, D, extraDark, bx, cy);
  }
  // ---- livery: lettering, the department seal and roof numbers, as decals that hug the paint ----
  const decal = T.livery ? buildLivery(B, T, trim) : null;
  // where the light bars go (built per vehicle, so each one flashes on its own)
  const bars = [];
  if (police || ems) {
    const ru = (W.ws[0] + (W.rw ? W.rw[1] : W.side[0])) / 2;
    if (T.unmarked) {
      // hidden lights: a pair in the grille, a bar along the top of the rear window
      const [, fy1] = faceY(0.999);
      bars.push({ kind: 'grille', x: 0, y: lerp(D.frontY, fy1, 0.62), z: L / 2 + 0.005, w: 0.5 });
      if (W.rw) bars.push({ kind: 'deck', x: 0, y: B.top(W.rw[1]) - 0.1, z: B.zOf(W.rw[1]) - 0.06, w: 0.8 });
    } else if (T.style === 'boxtruck') {
      const cu = 0.82, cyy = B.top(cu) + 0.01;
      bars.push({ kind: 'roof', x: 0, y: cyy, z: B.zOf(cu), w: 1.5 });
      bars.push({ kind: 'pod', x: 1.05, y: B.top(0.03), z: B.zOf(0.03) + 0.1, w: 0.22 }, { kind: 'pod', x: -1.05, y: B.top(0.03), z: B.zOf(0.03) + 0.1, w: 0.22 });
      bars.push({ kind: 'grille', x: 0, y: lerp(D.frontY, faceY(0.999)[1], 0.7), z: L / 2 + 0.005, w: 0.7 });
    } else if (T.style === 'armored') {
      bars.push({ kind: 'roof', x: 0, y: B.top(0.62) + 0.005, z: B.zOf(0.62) - 0.15, w: 1.5 });
      bars.push({ kind: 'grille', x: 0, y: 1.42, z: L / 2 + 0.005, w: 0.8 });
    } else {
      const roofYc = B.top(ru) + (D.crownRoof || 0.035);
      bars.push({ kind: 'roof', x: 0, y: roofYc, z: B.zOf(ru) - 0.1, w: Math.min(1.3, T.Wd * 0.64) });
      if (['sedan', 'ssedan', 'suv', 'pickup'].includes(T.style)) bars.push({ kind: 'push', x: 0, y: Math.min(B.belt(0.995) + 0.1, D.frontY + 0.71) - 0.04, z: L / 2 + 0.1, w: 0.5 });
    }
  }
  // ---- interior: lining, seats, dash and steering wheel (seen through the glass) ----
  // the cabin runs from the rear window (or the start of the side glass) to the windshield base; the headliner only under the roof
  const roofU0 = W.rw ? W.rw[1] : W.side[0], roofU1 = W.ws[0];
  const cabU0 = Math.max(W.side[0], roofU0 - 0.03) + 0.01, cabU1 = W.ws[1] - 0.02;
  if (!D.noInterior) {
    const lin = C(0x141518), seatC = C(0x26282c), dashC = C(0x1b1c1f);
    const uMid = (roofU0 + roofU1) / 2;
    const ix = B.Wh * B.twc(uMid) * 0.9;
    let roofIn = 9; for (let k = 0; k <= 8; k++) roofIn = Math.min(roofIn, B.top(lerp(roofU0, roofU1, k / 8)));
    roofIn -= 0.07;
    const iy0 = D.sill + 0.12, iz0 = B.zOf(cabU0), iz1 = B.zOf(cabU1);
    const beltIn = Math.min(B.belt(cabU0), B.belt(cabU1)) - 0.03;
    const rz0 = B.zOf(roofU0) + 0.06, rz1 = B.zOf(roofU1) - 0.06;
    if (rz1 > rz0) trim.quadOut([-ix, roofIn, rz0], [ix, roofIn, rz0], [ix, roofIn, rz1], [-ix, roofIn, rz1], lin, [0, -1, 0]);
    const rearTop = Math.min(B.top(cabU0), roofIn + 0.04) - 0.04;
    trim.quadOut([-ix, iy0, iz0], [ix, iy0, iz0], [ix, rearTop, iz0], [-ix, rearTop, iz0], lin, [0, 0, 1]);
    trim.quadOut([-ix, iy0, iz0], [ix, iy0, iz0], [ix, iy0, iz1], [-ix, iy0, iz1], lin, [0, 1, 0]);
    for (const s of [1, -1]) trim.quadOut([s * ix, iy0, iz0], [s * ix, iy0, iz1], [s * ix, beltIn, iz1], [s * ix, beltIn, iz0], lin, [-s, 0, 0]);
    const st = [D.seat[0] * Wh, D.seat[1], B.zOf(D.seat[2])];
    for (const sd of [1, -1]) {
      const x = sd * st[0];
      trim.box(x - 0.24, x + 0.24, st[1] - 0.2, st[1] - 0.06, st[2] - 0.3, st[2] + 0.22, seatC, true);
      trim.box(x - 0.23, x + 0.23, st[1] - 0.1, st[1] + 0.56, st[2] - 0.42, st[2] - 0.28, seatC);
      trim.box(x - 0.12, x + 0.12, st[1] + 0.58, st[1] + 0.76, st[2] - 0.42, st[2] - 0.32, seatC);
    }
    if (D.rearDoor) trim.box(-ix + 0.06, ix - 0.06, st[1] - 0.18, st[1] + 0.5, st[2] - 1.3, st[2] - 0.85, seatC);
    const dz = B.zOf(W.ws[1]) - 0.12, dy = B.belt(W.ws[1]) - 0.06;
    trim.box(-ix + 0.02, ix - 0.02, dy - 0.22, dy, dz - 0.4, dz, dashC);
    const wheel = new THREE.TorusGeometry(0.17, 0.022, 6, 18).rotateX(-1.15).translate(st[0], st[1] + 0.36, st[2] + 0.5);
    const wp = wheel.toNonIndexed().attributes.position.array;
    for (let i = 0; i < wp.length; i += 9) trim.tri([wp[i], wp[i + 1], wp[i + 2]], [wp[i + 3], wp[i + 4], wp[i + 5]], [wp[i + 6], wp[i + 7], wp[i + 8]], C(0x0e0e10));
  }
  // the door opening's dark inside, behind the driver's door
  if (!D.noInterior && !D.noDoorCut) {
    const x = Wh - 0.09, y0 = D.sill + 0.08, y1 = B.belt((D.door[0] + D.door[1]) / 2) - 0.02, z0 = B.zOf(D.door[0]) + 0.02, z1 = B.zOf(D.door[1]) - 0.02;
    trim.quadOut([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], C(0x0c0d0f), [1, 0, 0]);
  }
  // ---- the roof of a taxi carries a sign; police get their bar from the vehicle ----
  const roofU = D.roofU !== undefined ? D.roofU : (W.ws[0] + (W.rw ? W.rw[1] : W.side[0])) / 2;
  const roofY = B.top(roofU) + (D.crownRoof || 0.035);
  if (T.taxi) { const st = lit.p.length / 3; lit.box(-0.36, 0.36, roofY, roofY + 0.22, B.zOf(roofU) - 0.17, B.zOf(roofU) + 0.17, C(0xffe6a0)); (lightParts.sign = lightParts.sign || []).push([st, lit.p.length / 3]); }
  // ---- assemble: body parts first, the driver's door last so it can be hidden while a copy swings open ----
  const P0 = geo.paint[0];
  P0.addGeo(extra.build(), white);
  // black paint on the two-tone police cars: the paint material multiplies its colour by the vertex colour
  const paintAll = new IdxGeo(); paintAll.addGeo(P0.build(), white);
  const blackPaint = C(0x07080a);
  if (geo.paintK[0].count) paintAll.addGeo(geo.paintK[0].build(), blackPaint);
  const paintDoorStart = paintAll.count; paintAll.addGeo(geo.paint[1].build(), white);
  if (geo.paintK[1].count) paintAll.addGeo(geo.paintK[1].build(), blackPaint);
  // army camouflage: soft blotches of a darker and a lighter tone over the base colour
  if (T.camo) camoTint(paintAll);
  const glassAll = new IdxGeo(); glassAll.addGeo(geo.glass[0].build(), white);
  // privacy glass behind the B-pillar (the glass shader reads the vertex colour as tint and opacity)
  if (D.privacy && D.pillars.length) { const zp = B.zOf(D.pillars[0]); for (let i = 0; i < glassAll.p.length / 3; i++) if (glassAll.p[i * 3 + 2] < zp) glassAll.c.fill(0.38, i * 3, i * 3 + 3); }
  const glassDoorStart = glassAll.count; glassAll.addGeo(geo.glass[1].build(), white);
  // (green and blue carry the windscreen for the dirt: blue marks it, green is how far up the glass from its base,
  // over 1.6 m; the glass itself only reads red)
  for (let i = 0; i < glassAll.p.length / 3; i++) { glassAll.c[i * 3 + 1] = 0; glassAll.c[i * 3 + 2] = 0; }
  if (W.ws && wsV.size) {
    let kb = 0; for (let k = 1; k < K; k++) if (Math.abs(U[k] - W.ws[1]) < Math.abs(U[kb] - W.ws[1])) kb = k;
    for (const [id, [k, r]] of wsV) { const p = ring[k][r], q = ring[kb][r]; glassAll.c[id * 3 + 1] = Math.min(1, Math.hypot(p[1] - q[1], p[2] - q[2]) / 1.6); glassAll.c[id * 3 + 2] = 1; }
  }
  const trimAll = new IdxGeo();
  const d0 = geo.dark[0].build(); trimAll.addGeo(d0, dark);
  trimAll.addFlat(trim);
  recolor(trimAll, extraDark);
  const trimDoorStart = trimAll.count;
  trimAll.addGeo(geo.dark[1].build(), dark);
  trimAll.addFlat(trimDoor);
  // a coarse closed hull (about 600 triangles) that stands in for the whole car in the shadow map
  const shadow = (() => {
    const g = new IdxGeo(), JS = [0, 2, 4, 6, 8, 11, 14, 16], n = 20, rings = [], sec = Array.from({ length: NSEC }, () => [0, 0]);
    for (let k = 0; k <= n; k++) {
      const u = k / n, z = B.zOf(u), r = [];
      bodySection(B, u, sec);
      for (const j of JS) r.push(g.v(sec[j][0], sec[j][1], z));
      for (let q = JS.length - 2; q >= 1; q--) r.push(g.v(-sec[JS[q]][0], sec[JS[q]][1], z));
      rings.push(r);
    }
    const RR = rings[0].length;
    for (let k = 0; k < n; k++) for (let r = 0; r < RR; r++) { const r1 = (r + 1) % RR; g.tri(rings[k][r], rings[k][r1], rings[k + 1][r1]); g.tri(rings[k][r], rings[k + 1][r1], rings[k + 1][r]); }
    return g.build();
  })();
  // vertical profile for bodies landing on the car, and the rest of the model's measurements
  const top = new Float32Array(25);
  for (let i = 0; i < 25; i++) top[i] = Math.max(0.35, B.top(i / 24) + 0.01);
  const dU = (D.door[0] + D.door[1]) / 2;
  const paintG = smoothBuild(paintAll), trimG = smoothBuild(trimAll);
  wheelArchAttr(paintG, T, B); wheelArchAttr(trimG, T, B);
  const model = {
    paint: paintG, glass: smoothBuild(glassAll), trim: trimG, lit: lit.build(), shadow, lightParts, roofY, top, decal, bars,
    turret: T.turret ? buildTurret(T, B) : null, hideRider: !!D.hideRider,
    // armored bodies stop every bullet: one solid box, no glass to shoot through
    boxes: D.noInterior ? [[-T.Wd / 2, T.Wd / 2, 0.3, B.top(0.5) + 0.02, -T.L / 2, T.L / 2], [0, 0, -1, -1, 0, 0]] : undefined,
    doorStart: { paint: paintDoorStart, glass: glassDoorStart, trim: trimDoorStart },
    door: { x: B.Wh * B.hwc(dU), za: B.zOf(D.door[1]), zb: B.zOf(D.door[0]) },
    wheels: wheelList(T, B, Wh),
    seat: [D.seat[0] * Wh, D.seat[1], B.zOf(D.seat[2])],
    rim: D.rim || 'lux', hiQ, ws: !!(W.ws && wsV.size),
  };
  CarModels[key] = model;
  return model;
}
// the tyres: [x, radius, z, steers, side] for every wheel; the front axle steers (the front two on an 8x8)
function wheelList(T, B, Wh) {
  if (T.tracked) return [];
  const x = Wh - (T.tireW || 0.24) / 2 - 0.035 + (T.wheelOut || 0), out = [];
  const zs = B.wheelZ.slice().reverse(), nSteer = T.steerAxles || 1;
  zs.forEach((z, i) => { const st = i < nSteer ? 1 : 0; out.push([x, T.wr, z, st, 1], [-x, T.wr, z, st, -1]); });
  return out;
}
// colour-preserving append of a small geometry whose vertex colours were set per part
function recolor(dst, src) {
  const base = dst.p.length / 3;
  for (let k = 0; k < src.p.length; k++) dst.p.push(src.p[k]);
  for (let k = 0; k < src.c.length; k++) dst.c.push(src.c[k]);
  for (let k = 0; k < src.i.length; k++) dst.i.push(base + src.i[k]);
}
function smoothBuild(ig) { return ig.build(); }
// for the dirt (06g_dirt.js): how near each point is to a wheel arch, or in the spray the tyre throws back along
// the sill behind it (1 right round the arch, fading out behind and above)
function wheelArchAttr(g, T, B) {
  const P = g.attributes.position, n = P.count, a = new Float32Array(n), R = T.wr + 0.075, top = T.wr * 2 + 0.3;
  for (let i = 0; i < n; i++) {
    const y = P.getY(i), z = P.getZ(i);
    let k = 0;
    for (const wz of B.wheelZ) {
      const dz = z - wz, d = Math.hypot(dz, y - T.wr);
      k = Math.max(k, 1 - smooth01((d - R) / 0.6));
      if (dz < 0 && y < top) k = Math.max(k, Math.exp(dz / 1.15) * (1 - smooth01((y - 0.12) / (top - 0.12))));
    }
    a[i] = k;
  }
  g.setAttribute('aArch', new THREE.Float32BufferAttribute(a, 1));
}

// ---------- police livery ----------
// one atlas of lettering and badges (all original: the city's own seal, plain block lettering, unit numbers)
const LIVERY_CELLS = {
  policeK: [0, 0, 1024, 128], policeW: [0, 128, 1024, 128], seal: [0, 256, 128, 128], sealD: [128, 256, 128, 128],
  k9: [256, 256, 384, 128], swat: [640, 256, 256, 128], n911: [896, 256, 128, 128], transport: [0, 384, 1024, 128],
  csi: [0, 512, 1024, 128], command: [0, 640, 1024, 128], bombW: [0, 768, 1024, 128],
  num0: [0, 896, 256, 128], num1: [256, 896, 256, 128], num2: [512, 896, 256, 128], num3: [768, 896, 256, 128],
  transit: [0, 1024, 1024, 128], route: [0, 1152, 512, 128], route2: [512, 1152, 512, 128],
  amb: [0, 1280, 1024, 128], medic: [0, 1408, 512, 128], engine7: [512, 1408, 512, 128], fireW: [0, 1536, 1024, 128],
  sanit: [0, 1664, 1024, 128], parcel: [0, 1792, 1024, 128], quay: [0, 1920, 1024, 128],
};
const LIV_H = 2048;
const LIVERY_NUMS = ['1A12', '3A27', '5L40', '7K63'];
function makeLiveryAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = LIV_H;
  const g = c.getContext('2d');
  const text = (cell, str, col, weight = 900, fill = 0.92, stroke = null) => {
    const [x, y, w, h] = LIVERY_CELLS[cell];
    g.save();
    g.font = `${weight} ${Math.round(h * 0.86)}px "Oswald", "Arial Black", Arial, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const m = g.measureText(str), sc = Math.min(1, (w * fill) / Math.max(1, m.width));
    g.translate(x + w / 2, y + h / 2 + h * 0.03); g.scale(sc, 1);
    if (stroke) { g.lineWidth = h * 0.08; g.strokeStyle = stroke; g.strokeText(str, 0, 0); }
    g.fillStyle = col; g.fillText(str, 0, 0);
    g.restore();
  };
  text('policeK', 'POLICE', '#0b0c0e'); text('policeW', 'POLICE', '#f4f4f0');
  text('k9', 'K-9 UNIT', '#f4f4f0'); text('swat', 'SWAT', '#f4f4f0'); text('n911', '911', '#0b0c0e', 800, 0.8);
  text('transport', 'PRISONER TRANSPORT', '#0b0c0e', 800); text('csi', 'CRIME SCENE UNIT', '#13234a', 800);
  text('command', 'MOBILE COMMAND', '#13234a', 900); text('bombW', 'BOMB SQUAD', '#f4f4f0', 900);
  LIVERY_NUMS.forEach((n, i) => text('num' + i, n, '#0b0c0e', 900, 0.94));
  // the buses: the transit line's name, and the destination sign (amber dots on black)
  text('transit', 'COBALT BAY TRANSIT', '#1d4a7a', 800);
  { const [x, y, w, h] = LIVERY_CELLS.route; g.fillStyle = '#0a0a0b'; g.fillRect(x, y, w, h); }
  text('route', '12  DOWNTOWN', '#ffb22e', 700, 0.9);
  { const [x, y, w, h] = LIVERY_CELLS.route2; g.fillStyle = '#0a0a0b'; g.fillRect(x, y, w, h); }
  text('route2', '7  SANDLINE', '#ffb22e', 700, 0.9);
  // the ambulances and the fire department
  text('amb', 'AMBULANCE', '#c8141e', 900); text('medic', 'PARAMEDIC', '#1d3f7a', 800);
  text('engine7', 'ENGINE 7', '#f2c14e', 900); text('fireW', 'COBALT BAY FIRE DEPT.', '#f2c14e', 800);
  text('sanit', 'COBALT BAY SANITATION', '#f4f4f0', 800);
  text('parcel', 'COBALT PARCEL CO.', '#e8b84a', 900); text('quay', 'QUAYSIDE EXPRESS', '#c8141e', 900);
  // the seal: a navy ring with the city's name, a gold field, a seven-point star over the waves of the bay
  for (const [cell, dark] of [['seal', false], ['sealD', true]]) {
    const [x, y, w] = LIVERY_CELLS[cell], cx = x + w / 2, cy = y + w / 2, R = w * 0.47;
    g.fillStyle = dark ? '#f2efe6' : '#13234a'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    g.fillStyle = '#d8b04a'; g.beginPath(); g.arc(cx, cy, R * 0.7, 0, TAU); g.fill();
    g.fillStyle = dark ? '#13234a' : '#f2efe6'; g.font = `800 ${Math.round(w * 0.12)}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const word = (str, a0, a1, r) => { for (let k = 0; k < str.length; k++) { const a = lerp(a0, a1, (k + 0.5) / str.length); g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(str[k], 0, 0); g.restore(); } };
    word('COBALT BAY', -Math.PI * 0.92, -Math.PI * 0.08, R * 0.85);
    g.save(); g.translate(cx, cy); g.rotate(0); for (const [a0, a1] of [[Math.PI * 0.86, Math.PI * 0.14]]) { const s = 'POLICE'; for (let k = 0; k < s.length; k++) { const a = lerp(a0, a1, (k + 0.5) / s.length); g.save(); g.translate(Math.cos(a) * R * 0.85, Math.sin(a) * R * 0.85); g.rotate(a - Math.PI / 2); g.fillText(s[k], 0, 0); g.restore(); } } g.restore();
    g.fillStyle = '#13234a';
    g.beginPath(); for (let k = 0; k < 14; k++) { const a = -Math.PI / 2 + k / 14 * TAU, r = k % 2 ? R * 0.22 : R * 0.5; g.lineTo(cx + Math.cos(a) * r, cy - R * 0.08 + Math.sin(a) * r); } g.closePath(); g.fill();
    g.strokeStyle = '#2d5c9a'; g.lineWidth = w * 0.03;
    for (let k = 0; k < 2; k++) { g.beginPath(); for (let t = -1; t <= 1.001; t += 0.1) { const px = cx + t * R * 0.58, py = cy + R * (0.38 + k * 0.13) + Math.sin(t * 9) * R * 0.04; t <= -1 ? g.moveTo(px, py) : g.lineTo(px, py); } g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  return t;
}
const LiveryUV = cell => { const [x, y, w, h] = LIVERY_CELLS[cell]; return [x / 1024, 1 - (y + h) / LIV_H, (x + w) / 1024, 1 - y / LIV_H]; };
// the decal geometry for one vehicle type (positions, normals, uvs), plus any painted bands (written into the trim)
function buildLivery(B, T, trimGB) {
  const D = B.D, L = T.L, gb = new GeoBuilder(), P = [0, 0, 0, 0, 0, 0], sec = Array.from({ length: NSEC }, () => [0, 0]);
  const jOfY = (u, y) => {
    bodySection(B, u, sec);
    for (let j = 1; j < NSEC - 1; j++) { const a = sec[j][1], b = sec[j + 1][1]; if (y <= b && b > a) return j + clamp((y - a) / (b - a), 0, 1); }
    return NSEC - 1.001;
  };
  const flank = u => { bodySection(B, u, sec); return [sec[1][1], sec[8][1]]; };
  const put = (tg, q, col) => { tg.p.push(q[0], q[1], q[2]); tg.n.push(q[3], q[4], q[5]); tg.c.push(col.r, col.g, col.b); tg.u.push(q[6], q[7]); };
  const quad = (gr, a, b, col, tg = gb) => {
    const q0 = gr[a][b], q1 = gr[a][b + 1], q2 = gr[a + 1][b + 1], q3 = gr[a + 1][b];
    const ax = q2[0] - q0[0], ay = q2[1] - q0[1], az = q2[2] - q0[2], bx = q3[0] - q1[0], by = q3[1] - q1[1], bz = q3[2] - q1[2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    if (nx * (q0[3] + q2[3]) + ny * (q0[4] + q2[4]) + nz * (q0[5] + q2[5]) < 0) { put(tg, q0, col); put(tg, q2, col); put(tg, q1, col); put(tg, q0, col); put(tg, q3, col); put(tg, q2, col); }
    else { put(tg, q0, col); put(tg, q1, col); put(tg, q2, col); put(tg, q0, col); put(tg, q2, col); put(tg, q3, col); }
  };
  const white = C(0xffffff);
  // a decal on the flank: centred at z, height y, w by h metres; side 1 = left (+x)
  const side = (zc, yc, w, h, cell, sides = [1, -1], target = gb, col = white) => {
    const uv = cell ? LiveryUV(cell) : [0, 0, 1, 1];
    for (const s of sides) {
      const nu = Math.max(2, Math.ceil(w / 0.1) + 1), nv = 4, grid = [];
      for (let a = 0; a < nu; a++) {
        const t = a / (nu - 1), u = clamp((zc - w / 2 + w * t) / L + 0.5, 0.001, 0.999), row = [];
        for (let b = 0; b < nv; b++) {
          const y = yc - h / 2 + h * b / (nv - 1);
          bodyPointOut(B, u, jOfY(u, y), s, target === gb ? 0.006 : 0.004, P);
          const ix = s > 0 ? 1 - t : t;
          row.push([P[0], P[1], P[2], P[3], P[4], P[5], lerp(uv[0], uv[2], ix), lerp(uv[1], uv[3], b / (nv - 1))]);
        }
        grid.push(row);
      }
      for (let a = 0; a < nu - 1; a++) for (let b = 0; b < nv - 1; b++) quad(grid, a, b, col, target);
    }
  };
  // lettering across the roof, read from behind
  const roof = (zc, w, h, cell) => {
    const uv = LiveryUV(cell), nx = 6, nz = 4, grid = [];
    for (let a = 0; a < nz; a++) {
      const t = a / (nz - 1), u = (zc - h / 2 + h * t) / L + 0.5, row = [];
      bodySection(B, u, sec);
      const x14 = sec[14][0];
      for (let b = 0; b < nx; b++) {
        const sx = lerp(w / 2, -w / 2, b / (nx - 1)), ax = Math.abs(sx);
        // the roof's height at this x, from the top three points of the section
        let y;
        if (ax <= sec[15][0]) y = lerp(sec[16][1], sec[15][1], ax / Math.max(1e-3, sec[15][0]));
        else y = lerp(sec[15][1], sec[14][1], clamp((ax - sec[15][0]) / Math.max(1e-3, x14 - sec[15][0]), 0, 1));
        row.push([sx, y + 0.008, B.zOf(u), 0, 1, 0, lerp(uv[0], uv[2], b / (nx - 1)), lerp(uv[1], uv[3], t)]);
      }
      grid.push(row);
    }
    for (let a = 0; a < nz - 1; a++) for (let b = 0; b < nx - 1; b++) quad(grid, a, b, white);
  };
  // flat lettering on a square rear face, read from behind
  const rear = (yc, w, h, cell, xc = 0) => {
    const uv = LiveryUV(cell), z = -L / 2 - 0.008;
    const g2 = [[[xc + w / 2, yc - h / 2, z, 0, 0, -1, uv[0], uv[1]], [xc + w / 2, yc + h / 2, z, 0, 0, -1, uv[0], uv[3]]], [[xc - w / 2, yc - h / 2, z, 0, 0, -1, uv[2], uv[1]], [xc - w / 2, yc + h / 2, z, 0, 0, -1, uv[2], uv[3]]]];
    quad(g2, 0, 0, white);
  };
  // a painted band down both flanks (into the trim, so it takes no texture)
  const band = (z0, z1, y0, y1, col) => side((z0 + z1) / 2, (y0 + y1) / 2, z1 - z0, y1 - y0, null, [1, -1], trimGB, C(col));
  const zOfU = u => B.zOf(u), mid = (a, b) => (a + b) / 2;
  const fl = flank(0.5), flH = fl[1] - fl[0];
  const lv = T.livery;
  const numCell = 'num' + (Math.abs(Math.round(L * 100 + T.Wd * 37)) % 4);
  if (lv === 'bw' || lv === 'bwDark' || lv === 'k9' || lv === 'tactical') {
    const dark = lv !== 'bw' && lv !== 'k9';
    const dz = mid(zOfU(D.door[0]), zOfU(D.door[1])), dl = zOfU(D.door[1]) - zOfU(D.door[0]);
    const yS = fl[0] + flH * 0.62, sz = Math.min(0.42, flH * 0.62);
    if (lv !== 'tactical') side(dz, yS, sz, sz, dark ? 'sealD' : 'seal');
    if (D.rearDoor) {
      const rz = mid(zOfU(D.rearDoor[0]), zOfU(D.rearDoor[1])), rl = zOfU(D.rearDoor[1]) - zOfU(D.rearDoor[0]);
      side(rz, fl[0] + flH * 0.55, rl * 0.86, rl * 0.86 / 6.2, dark ? 'policeW' : 'policeK');
    } else if (lv !== 'tactical') side(dz, fl[0] + flH * 0.24, dl * 0.8, dl * 0.8 / 6.2, dark ? 'policeW' : 'policeK');
    if (lv === 'tactical') side(dz, fl[0] + flH * 0.55, dl * 0.8, dl * 0.8 / 6.2, 'policeW');
    if (lv === 'k9') { const qz = mid(zOfU(0.05), zOfU(D.rearDoor ? D.rearDoor[0] : D.door[0])); side(qz, fl[0] + flH * 0.58, 0.62, 0.62 / 3, 'k9'); }
    // the 911 and unit number on the rear quarter, the number again on the roof for the helicopter
    if (lv === 'bw' && D.rearDoor) side(mid(zOfU(0.06), zOfU(D.rearDoor[0])), fl[0] + flH * 0.62, 0.22, 0.22, 'n911');
    const ru = D.win.rw ? (D.win.rw[1] + D.win.ws[0]) / 2 : (D.win.side[0] + D.win.ws[0]) / 2;
    if (lv === 'bw' || lv === 'k9') roof(B.zOf(ru) - 0.35, Math.min(1.05, T.Wd * 0.52), 0.5, numCell);
  } else if (lv === 'transport' || lv === 'csi') {
    const cz0 = zOfU(D.cargo[0]), cz1 = zOfU(D.cargo[1]), cl = cz1 - cz0, cm = mid(cz0, cz1);
    const yb = fl[0] + flH * 0.18;
    band(cz0 - 0.1, zOfU(0.995), yb - 0.07, yb + 0.07, lv === 'csi' ? 0x1f4fa8 : 0x13234a);
    side(cm, fl[0] + flH * 0.62 + 0.25, cl * 0.62, cl * 0.62 / 6.2, 'policeK');
    side(cm - cl * 0.04, fl[0] + flH * 0.62 - 0.08, cl * 0.74, cl * 0.74 / 8, lv === 'csi' ? 'csi' : 'transport');
    side(mid(zOfU(D.door[0]), zOfU(D.door[1])), fl[0] + flH * 0.55, 0.36, 0.36, 'seal');
    rear(1.55, 0.95, 0.15, 'policeK');
  } else if (lv === 'swat') {
    const cz0 = zOfU(D.cargo[0]), cz1 = zOfU(D.cargo[1]), cm = mid(cz0, cz1);
    side(cm, fl[0] + flH * 0.42, 1.5, 1.5 / 6.2, 'policeW');
    side(cm, fl[0] + flH * 0.75, 0.62, 0.31, 'swat');
    side(mid(zOfU(D.door[0]), zOfU(D.door[1])), fl[0] + flH * 0.5, 0.42, 0.42, 'sealD');
    rear(1.32, 0.95, 0.15, 'policeW');
  } else if (lv === 'ambulance') {
    // a red band the length of the van, AMBULANCE above it, PARAMEDIC on the front doors, AMBULANCE across the back
    const cz0 = zOfU(D.cargo[0]), cz1 = zOfU(D.cargo[1]), cl = cz1 - cz0, cm = mid(cz0, cz1);
    const yb = fl[0] + flH * 0.3;
    band(zOfU(0.02), zOfU(0.985), yb - 0.11, yb + 0.11, 0xc8141e);
    band(zOfU(0.02), zOfU(0.985), yb + 0.15, yb + 0.19, 0x1d3f7a);
    side(cm, fl[0] + flH * 0.62 + 0.32, cl * 0.84, cl * 0.84 / 8, 'amb');
    side(mid(zOfU(D.door[0]), zOfU(D.door[1])), fl[0] + flH * 0.6, 0.62, 0.62 / 4, 'medic');
    rear(1.75, 1.1, 0.14, 'amb');
  } else if (lv === 'garbage') {
    // a white band low down and the department's name along the body
    const cz0 = zOfU(D.cargo[0]), cz1 = zOfU(D.cargo[1]), cl = cz1 - cz0, cm = mid(cz0, cz1);
    band(zOfU(0.01), zOfU(0.995), 0.95, 1.2, 0xf4f4f0);
    side(cm, B.top(0.4) - 0.9, cl * 0.8, cl * 0.8 / 8, 'sanit');
  } else if (lv === 'parcel' || lv === 'quay') {
    // a delivery van: the company's name big along the cargo sides and across the back, a stripe below it
    const cz0 = zOfU(D.cargo[0]), cz1 = zOfU(D.cargo[1]), cl = cz1 - cz0, cm = mid(cz0, cz1);
    const yb = fl[0] + flH * 0.3;
    band(zOfU(0.02), zOfU(0.985), yb - 0.06, yb + 0.06, lv === 'parcel' ? 0xd8a838 : 0xc8141e);
    side(cm, fl[0] + flH * 0.62 + 0.25, cl * 0.84, cl * 0.84 / 8, lv);
    rear(1.65, 1.0, 0.13, lv);
  } else if (lv === 'fire') {
    // a white stripe down the red, the department across the lockers, the engine number on the cab doors
    const cz0 = zOfU(D.cargo[0]), cz1 = zOfU(D.cargo[1]), cl = cz1 - cz0, cm = mid(cz0, cz1);
    const top = B.top(0.4);
    band(zOfU(0.01), zOfU(0.995), 1.0, 1.14, 0xf2efe6);
    side(cm, top - 0.32, cl * 0.8, cl * 0.8 / 8, 'fireW');
    side(mid(zOfU(D.door[0]), zOfU(D.door[1])), fl[0] + flH * 0.55, 0.7, 0.7 / 4, 'engine7');
  } else if (lv === 'command' || lv === 'bomb') {
    const cz0 = zOfU(D.cargo[0]), cz1 = zOfU(D.cargo[1]), cl = cz1 - cz0, cm = mid(cz0, cz1);
    const top = B.top(0.4);
    band(cz0, zOfU(0.995), 1.12, 1.3, lv === 'command' ? 0x13234a : 0xd8b04a);
    side(cm, top - 0.75, cl * 0.72, cl * 0.72 / 8, lv === 'command' ? 'command' : 'bombW');
    side(cm, top - 1.55, cl * 0.42, cl * 0.42 / 6.2, lv === 'command' ? 'policeK' : 'policeW');
    side(mid(zOfU(D.door[0]), zOfU(D.door[1])), fl[0] + flH * 0.5, 0.4, 0.4, lv === 'command' ? 'seal' : 'sealD');
    rear(top - 0.6, 1.3, 0.21, lv === 'command' ? 'policeK' : 'policeW', 0.3);
  }
  return gb.p.length ? gb.build() : null;
}

// ---------- tracked armor: tracks, road wheels, turrets ----------
// both tracks: the ground run with its links, the drive sprocket and idler, the road wheels under the side skirts
function trackRun(T, B, D, g, bx, cy) {
  const Wh = T.Wd / 2, tw = T.style === 'tankHull' ? 0.64 : 0.54, L = T.L;
  const z0 = -L / 2 + 0.42, z1 = L / 2 - 0.5, nW = T.style === 'tankHull' ? 7 : 6, rw = T.style === 'tankHull' ? 0.34 : 0.3;
  const trackC = C(0x222320), wheelC = C(0x3a3c30), hubC = C(0x5a5c48);
  for (const s of [1, -1]) {
    const xc = s * (Wh - tw / 2 - 0.04);
    // the ground run and the top run (hidden under the skirt, seen at the ends)
    bx(g, xc - tw / 2, xc + tw / 2, 0.0, 0.1, z0, z1, trackC);
    bx(g, xc - tw / 2, xc + tw / 2, 0.82, 0.9, z0 + 0.2, z1 - 0.1, trackC);
    for (let z = z0 + 0.06; z < z1; z += 0.17) bx(g, xc - tw / 2 - 0.01, xc + tw / 2 + 0.01, 0.0, 0.13, z - 0.03, z + 0.03, C(0x2c2d2a));
    // sprocket at the back, idler at the front, the track wrapping round them
    for (const [z, r] of [[z0 + 0.05, 0.42], [z1 - 0.02, 0.38]]) {
      g.addGeo(new THREE.CylinderGeometry(r, r, tw, 18).rotateZ(Math.PI / 2), trackC, M4(xc, r + 0.05, z));
      g.addGeo(new THREE.CylinderGeometry(r * 0.8, r * 0.8, tw + 0.04, 14).rotateZ(Math.PI / 2), wheelC, M4(xc, r + 0.05, z));
    }
    // road wheels in pairs, with hub caps on the outside
    for (let k = 0; k < nW; k++) {
      const z = lerp(z0 + 0.75, z1 - 0.6, k / (nW - 1));
      g.addGeo(new THREE.CylinderGeometry(rw, rw, tw * 0.86, 16).rotateZ(Math.PI / 2), wheelC, M4(xc, rw + 0.08, z));
      g.addGeo(new THREE.CylinderGeometry(rw * 0.35, rw * 0.35, tw * 0.92, 10).rotateZ(Math.PI / 2), hubC, M4(xc, rw + 0.08, z));
    }
    // the lower edge of the skirt is a rubber flap
    bx(g, s * (Wh - 0.02) - 0.03, s * (Wh - 0.02) + 0.03, D.sill - 0.14, D.sill + 0.02, -L / 2 + 0.3, L / 2 - 0.4, C(0x1a1b18));
  }
  // the engine deck grilles at the back, the driver's hatch and periscopes at the front
  const dy = B.top(0.2);
  for (let k = 0; k < 6; k++) bx(g, -1.2, 1.2, dy - 0.005, dy + 0.012, B.zOf(0.06) + k * 0.28, B.zOf(0.06) + k * 0.28 + 0.16, C(0x262820));
  cy(g, 0, B.top(0.82) - 0.01, B.top(0.82) + 0.06, B.zOf(0.82), 0.32, C(0x3a3c30), 14);
  for (const x of [-0.25, 0, 0.25]) bx(g, x - 0.07, x + 0.07, B.top(0.86), B.top(0.86) + 0.07, B.zOf(0.86) - 0.04, B.zOf(0.86) + 0.04, C(0x0d1116));
  // tow cables and hooks, a stowage box, two whip antennas
  for (const s of [1, -1]) bx(g, s * 0.9 - 0.05, s * 0.9 + 0.05, B.top(0.97) - 0.1, B.top(0.97) + 0.02, L / 2 - 0.06, L / 2 + 0.06, C(0x2a2c24));
}
// a turret: an angular prism (wide front, overhanging bustle), hatches, sights, the gun on its own pivot
function buildTurret(T, B) {
  if (T.turret === 'spg' || T.turret === 'mlrs') return buildBigTurret(T, B);
  const mbt = T.turret === 'mbt';
  const paint = new IdxGeo(), dark = new IdxGeo(), gunP = new IdxGeo(), gunD = new IdxGeo();
  const white = C(0xffffff), gunC = C(0x2a2c24), olive = C(0x3c3f2c), black = C(0x111111);
  // [x, z] round the plan at the bottom and the top of the turret walls
  const b0 = mbt ? [[0.75, 1.75], [1.65, 0.95], [1.78, -1.2], [1.62, -2.35], [-1.62, -2.35], [-1.78, -1.2], [-1.65, 0.95], [-0.75, 1.75]]
    : [[0.5, 1.0], [0.95, 0.6], [1.0, -0.8], [0.8, -1.2], [-0.8, -1.2], [-1.0, -0.8], [-0.95, 0.6], [-0.5, 1.0]];
  const b1 = mbt ? [[0.62, 1.45], [1.48, 0.82], [1.6, -1.15], [1.46, -2.2], [-1.46, -2.2], [-1.6, -1.15], [-1.48, 0.82], [-0.62, 1.45]]
    : [[0.42, 0.85], [0.82, 0.52], [0.88, -0.72], [0.7, -1.08], [-0.7, -1.08], [-0.88, -0.72], [-0.82, 0.52], [-0.42, 0.85]];
  const h = mbt ? 0.84 : 0.72;
  const prism = (g, bot, topP, y0, y1, col) => {
    const n = bot.length, base = g.p.length / 3;
    // each wall face gets its own four vertices (flat shading on an armored turret)
    for (let k = 0; k < n; k++) {
      const a = bot[k], b2 = bot[(k + 1) % n], c2 = topP[(k + 1) % n], d = topP[k];
      const i0 = g.v(a[0], y0, a[1], col), i1 = g.v(b2[0], y0, b2[1], col), i2 = g.v(c2[0], y1, c2[1], col), i3 = g.v(d[0], y1, d[1], col);
      g.tri(i0, i1, i2); g.tri(i0, i2, i3);
    }
    // the roof (a fan over the convex top polygon)
    const c0 = g.v(0, y1, (topP.reduce((s0, q) => s0 + q[1], 0) / n), col), ids = topP.map(q => g.v(q[0], y1, q[1], col));
    for (let k = 0; k < n; k++) g.tri(c0, ids[k], ids[(k + 1) % n]);
    void base;
  };
  prism(paint, b0, b1, 0, h, white);
  const camoAfter = () => { if (T.camo) { camoTint(paint, 0.4); camoTint(gunP, 0.4); } };
  const boxA = (g, x0, x1, y0, y1, z0, z1, col) => g.addGeo(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), col, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  const cylA = (g, x, y0, y1, z, r, col, seg = 12, rx = 0, rz = 0) => g.addGeo(new THREE.CylinderGeometry(r, r, y1 - y0, seg), col, M4(x, (y0 + y1) / 2, z, rx, 0, rz));
  if (mbt) {
    // commander's cupola with its machine gun, the loader's hatch, the gunner's sight, smoke launchers, the bustle rack
    cylA(paint, -0.62, h, h + 0.32, -0.55, 0.38, white, 16); cylA(dark, -0.62, h + 0.32, h + 0.36, -0.55, 0.34, olive, 16);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; boxA(dark, -0.62 + Math.cos(a) * 0.36 - 0.05, -0.62 + Math.cos(a) * 0.36 + 0.05, h + 0.14, h + 0.24, -0.55 + Math.sin(a) * 0.36 - 0.04, -0.55 + Math.sin(a) * 0.36 + 0.04, C(0x0d1116)); }
    dark.addGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 8).rotateX(Math.PI / 2), gunC, M4(-0.62, h + 0.5, 0.0));
    boxA(dark, -0.72, -0.52, h + 0.38, h + 0.56, -0.7, -0.35, gunC);
    cylA(paint, 0.62, h, h + 0.08, -0.45, 0.36, white, 14);
    boxA(paint, 0.82, 1.22, h, h + 0.34, 0.25, 0.75, white); boxA(dark, 0.86, 1.18, h + 0.08, h + 0.28, 0.75, 0.77, C(0x0d1116));
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) dark.addGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8).rotateX(-1.2).rotateY(s * 0.4), olive, M4(s * (1.42 + k * 0.05), h * 0.62 + k * 0.06, 0.9 - k * 0.1));
    for (const x of [-1.5, -0.5, 0.5, 1.5]) boxA(dark, x - 0.04, x + 0.04, 0.05, 0.6, -2.95, -2.35, C(0x2a2c24));
    boxA(dark, -1.55, 1.55, 0.55, 0.6, -2.95, -2.35, C(0x2a2c24)); boxA(dark, -1.55, 1.55, 0.05, 0.1, -2.95, -2.35, C(0x2a2c24));
    boxA(dark, -1.4, 1.4, 0.12, 0.5, -2.85, -2.45, C(0x5a5a3c));
    for (const x of [1.3, -1.3]) cylA(dark, x, h, h + 2.4, -2.0, 0.01, black, 4);
  } else {
    // the IFV: a two-man turret, the missile launcher box on its side, a sight, smoke launchers
    boxA(paint, 1.0, 1.42, 0.12, 0.62, -0.7, 0.55, white); boxA(dark, 1.04, 1.38, 0.16, 0.58, 0.55, 0.57, C(0x0d1116));
    boxA(paint, -0.55, -0.15, h, h + 0.3, -0.2, 0.25, white); boxA(dark, -0.52, -0.18, h + 0.06, h + 0.26, 0.25, 0.27, C(0x0d1116));
    cylA(paint, 0.35, h, h + 0.08, -0.5, 0.3, white, 14);
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) dark.addGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 8).rotateX(-1.2), olive, M4(s * (0.75 + k * 0.05), h * 0.6 + k * 0.05, 0.75));
    for (const x of [0.75, -0.75]) cylA(dark, x, h, h + 2.0, -1.0, 0.01, black, 4);
  }
  // the gun: mantlet, barrel, bore evacuator, muzzle (in the gun's own frame, pointing +z from its trunnion)
  const gl = mbt ? 5.3 : 2.4, gr = mbt ? 0.088 : 0.042;
  if (mbt) boxA(gunP, -0.55, 0.55, -0.28, 0.28, -0.1, 0.42, white);
  else boxA(gunP, -0.3, 0.3, -0.2, 0.2, -0.05, 0.3, white);
  gunD.addGeo(new THREE.CylinderGeometry(gr, gr * 1.1, gl, 16).rotateX(Math.PI / 2), gunC, M4(0, 0, 0.4 + gl / 2));
  if (mbt) gunD.addGeo(new THREE.CylinderGeometry(gr * 1.55, gr * 1.55, 0.55, 16).rotateX(Math.PI / 2), gunC, M4(0, 0, 0.4 + gl * 0.62));
  gunD.addGeo(new THREE.CylinderGeometry(gr * 1.3, gr * 1.3, mbt ? 0.18 : 0.28, 14).rotateX(Math.PI / 2), C(0x1a1b18), M4(0, 0, 0.4 + gl - 0.06));
  if (mbt) gunD.addGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6).rotateX(Math.PI / 2), gunC, M4(0.4, 0.12, 0.6));
  const ry = B.top(0.45);
  const pz = mbt ? B.zOf(0.47) : B.zOf(0.5), px = mbt ? 0 : -0.25;
  camoAfter();
  return {
    paint: paint.build(), trim: dark.build(), gunPaint: gunP.build(), gunTrim: gunD.build(),
    pivot: [px, ry - 0.02, pz], gunPivot: mbt ? [0, h * 0.5, 1.45] : [0, h * 0.55, 0.85], muzzle: 0.4 + gl, kind: T.turret,
    elev: mbt ? [-0.16, 0.36] : [-0.15, 0.95], reload: mbt ? 3.6 : 0.16, traverse: mbt ? 0.75 : 1.2,
  };
}

// the howitzer's tall armored house with its long gun, and the rocket launcher's pod of tubes
function buildBigTurret(T, B) {
  const spg = T.turret === 'spg';
  const paint = new IdxGeo(), dark = new IdxGeo(), gunP = new IdxGeo(), gunD = new IdxGeo();
  const white = C(0xffffff), gunC = C(0x2a2c24), black = C(0x111111), olive = C(0x3c3f2c);
  const boxA = (g, x0, x1, y0, y1, z0, z1, col) => g.addGeo(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), col, M4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  const cylA = (g, x, y0, y1, z, r, col, seg = 12) => g.addGeo(new THREE.CylinderGeometry(r, r, y1 - y0, seg), col, M4(x, (y0 + y1) / 2, z));
  let gl = 0, h = 0;
  if (spg) {
    // a big slab-sided house over the back of the hull, hatches and a machine gun on top, stowage on the sides
    h = 1.3;
    boxA(paint, -1.55, 1.55, 0, h, -2.3, 1.5, white); boxA(paint, -1.45, 1.45, h - 0.02, h + 0.06, -2.2, 1.4, white);
    cylA(paint, 0.75, h, h + 0.22, -0.6, 0.33, white, 14); cylA(dark, 0.75, h + 0.22, h + 0.25, -0.6, 0.3, olive, 14);
    dark.addGeo(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8).rotateX(Math.PI / 2), gunC, M4(0.75, h + 0.45, -0.2));
    boxA(paint, -1.0, -0.4, h, h + 0.12, -1.6, -1.0, white);
    for (const s of [1, -1]) { boxA(dark, s * 1.55 - 0.05, s * 1.55 + 0.05, 0.3, 0.9, -1.9, 0.9, C(0x2a2c24)); for (let k = 0; k < 4; k++) dark.addGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8).rotateX(-1.2), olive, M4(s * (1.2 - k * 0.12), h * 0.7, 1.55)); }
    for (const x of [1.3, -1.3]) cylA(dark, x, h, h + 2.2, -2.0, 0.01, black, 4);
    gl = 6.6;
    boxA(gunP, -0.6, 0.6, -0.35, 0.35, -0.15, 0.5, white);
    gunD.addGeo(new THREE.CylinderGeometry(0.085, 0.1, gl, 16).rotateX(Math.PI / 2), gunC, M4(0, 0, 0.5 + gl / 2));
    gunD.addGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.6, 16).rotateX(Math.PI / 2), gunC, M4(0, 0, 0.5 + gl * 0.55));
    boxA(gunD, -0.2, 0.2, -0.12, 0.12, 0.3 + gl, 0.75 + gl, C(0x1a1b18));
  } else {
    // the launcher: a frame on the turntable, the pod of twelve tubes that tilts up
    h = 0.45;
    boxA(dark, -1.0, 1.0, 0, 0.22, -1.2, 1.2, C(0x2a2c24)); cylA(dark, 0, 0.22, 0.45, 0, 0.7, C(0x2a2c24), 16);
    for (const s of [1, -1]) boxA(paint, s * 0.95 - 0.08, s * 0.95 + 0.08, 0.2, 0.9, -0.4, 0.4, white);
    gl = 4.0;
    boxA(gunP, -1.05, 1.05, -0.05, 0.9, -0.2, gl, white);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) cylA(gunD, -0.85 + c * 0.34, 0.1 + r * 0.42, 0.1 + r * 0.42, 0, 0.13, black, 10);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) gunD.addGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 10).rotateX(Math.PI / 2), black, M4(-0.85 + c * 0.34, 0.25 + r * 0.38, gl + 0.01));
  }
  if (T.camo) { camoTint(paint, 0.4); camoTint(gunP, 0.4); }
  const ry = spg ? B.top(0.45) : B.top(0.28), pz = spg ? B.zOf(0.4) : B.zOf(0.28);
  return {
    paint: paint.build(), trim: dark.build(), gunPaint: gunP.build(), gunTrim: gunD.build(),
    pivot: [0, ry - 0.02, pz], gunPivot: spg ? [0, h * 0.62, 1.4] : [0, h + 0.05, -1.8], muzzle: spg ? 0.5 + gl + 0.4 : gl, kind: T.turret,
    elev: spg ? [-0.05, 1.0] : [0, 0.95], reload: spg ? 5.5 : 7, traverse: spg ? 0.6 : 0.7,
  };
}

function camoTint(ig, off = 0) {
  const cp = ig.p, cc = ig.c;
  for (let i = 0; i < cp.length; i += 3) {
    const x = cp[i] + off * 3, y = cp[i + 1], z = cp[i + 2] + off * 7;
    const n = vnoise2(x * 0.55 + z * 0.31 + 11, y * 0.7 - z * 0.42) * 0.6 + vnoise2(x * 1.3 - y * 0.5, z * 1.1 + 3) * 0.4;
    const k = n > 0.6 ? 0.58 : n < 0.34 ? 1.22 : 1.0;
    cc[i] *= k; cc[i + 1] *= k; cc[i + 2] *= k * (k > 1 ? 0.9 : 1);
  }
}
