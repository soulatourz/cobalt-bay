// ============================================================
// The tuning garages: six drive-in shops across the city, each with its own look and a house specialty (a quarter
// off that kind of work). Here: where each one stands (two of them in place of an old storefront), clearing its
// footprint and the way in from the street, what's solid (the walls round the bays, the office, the roll-up door,
// the roof), and the spots a visit uses (the bay, the turntable, the lift). Drawn in 04p_garages.js; visits (drive
// in, the door comes down, the turntable, the menu) in 10y_garages.js.
// ============================================================
const GARAGE_SITES = [
  { id: 'slowroll', name: 'Slow Roll Customs', sign: 'SLOW ROLL', tag: 'CUSTOMS', r: [449.2, 469, 571, 585.6], front: 'N', office: 1,
    spec: { sections: ['stance'], tags: ['lowrider'] }, specName: 'stance, hydraulics and lowrider work',
    wall: '#e8d9c0', accent: '#7a1a3a', signBg: '#7a1a3a', signFg: '#ffe9b0', floor: '#8a8478',
    show: { type: 'sedan', mods: { paint: '#560b17', finish: 'candy', rim: 'wire', rimCol: '#f2f5f8', tyre: 'white', stance: 3, livery: 'pin', paint2: '#e0b84a', plate: 'classic', plateText: 'LO RIDE' } } },
  { id: 'kestrel', name: 'Kestrel & Vale Atelier', sign: 'KESTREL & VALE', tag: 'ATELIER', r: [528.1, 549, 171, 188.1], front: 'N', office: 0,
    spec: { sections: ['paint'] }, specName: 'paint and finishes',
    wall: '#f1efe9', accent: '#1d2433', signBg: '#121620', signFg: '#d8c08a', floor: '#cfcac0',
    show: { type: 'super', mods: { paint: '#2c5af8', finish: 'chameleon', pearl: '#8a3cf0', rim: 'mono', rimCol: '#141517', tyre: 'low', stance: 2, spoiler: 'swan', front: 'splitter', mirrors: 'carbon' } } },
  { id: 'torque', name: 'Torque Theory', sign: 'TORQUE THEORY', tag: 'PERFORMANCE', r: [1371, 1389, 332, 354], front: 'W', office: 1,
    spec: { sections: ['perf'] }, specName: 'engine, gearbox, brakes and suspension',
    wall: '#3a3f46', accent: '#e8b21e', signBg: '#1a1c20', signFg: '#e8b21e', floor: '#7a7c80',
    show: { type: 'sports', mods: { paint: '#f2c21c', finish: 'gloss', livery: 'twin', paint2: '#0c0d0f', rim: 'split', rimCol: '#141517', tyre: 'low', stance: 2, spoiler: 'gt', front: 'canards', hood: 'vents' } } },
  { id: 'saltline', name: 'Saltline Wraps & Wheels', sign: 'SALTLINE', tag: 'WRAPS & WHEELS', r: [651, 673, 932, 949], front: 'S', office: 0,
    spec: { sections: ['livery', 'lights', 'plates'] }, specName: 'wraps, liveries, lights and plates',
    wall: '#f4f1ea', accent: '#1aa8c8', signBg: '#1aa8c8', signFg: '#ffffff', floor: '#bdb8ae',
    show: { type: 'compact', mods: { paint: '#8cd4b4', finish: 'gloss', livery: 'flames', rim: 'aero', rimCol: '#f2f5f8', neon: '#20f0ff', head: 'ice', tint: 2, plate: 'sunset', plateText: 'SALTY' } } },
  { id: 'bollard', name: 'Bollard Bros. Off-Road', sign: 'BOLLARD BROS.', tag: 'OFF-ROAD', r: [1012, 1029, 759, 781], front: 'E', office: 1,
    spec: { tags: ['offroad'] }, specName: 'lift kits, all-terrain gear and armor',
    wall: '#857560', accent: '#d8621e', signBg: '#2a2622', signFg: '#d8621e', floor: '#8a8070',
    show: { type: 'pickup', mods: { paint: '#4b5232', finish: 'satin', rim: 'beadlock', rimCol: '#141517', tyre: 'offroad', stance: 5, front: 'bullbar', roof: 'lightbar' } } },
  { id: 'redline', name: 'Redline Foundry', sign: 'REDLINE FOUNDRY', tag: 'RACE BODYWORK', r: [171, 193, 292, 309], front: 'S', office: 1,
    spec: { sections: ['body'] }, specName: 'body kits and aero',
    wall: '#9a3a2a', accent: '#f2efe6', signBg: '#141414', signFg: '#e8201c', floor: '#7d7a76',
    show: { type: 'muscle', mods: { paint: '#f2f2ee', finish: 'gloss', livery: 'number', num: 77, rim: 'star', rimCol: '#141517', tyre: 'low', fenders: 'wide', skirts: 'carbon', rear: 'race', spoiler: 'gt', front: 'splitter', hood: 'carbon' } } },
];
// the shell: walls, the roof over the clear height, the drive-in bay and its roll-up door, the office's width
const GAR = { H: 6.2, CL: 5.6, wall: 0.3, bayW: 8.0, officeW: 4.6, doorW: 5.0, doorH: 4.0, tt: 3.1 };
const Garages = {
  list: [],
  // the garage a spot is inside (under its roof), if any
  at(x, z) { for (const g of this.list) if (x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1) return g; return null; },
  layout() {
    this.list = [];
    for (const S of GARAGE_SITES) {
      const [x0, x1, z0, z1] = S.r;
      const W = S.front === 'N' ? wallFrame(x1, z0, x0, z0) : S.front === 'S' ? wallFrame(x0, z1, x1, z1) : S.front === 'E' ? wallFrame(x1, z1, x1, z0) : wallFrame(x0, z0, x0, z1);
      const len = W.len, D = S.front === 'N' || S.front === 'S' ? z1 - z0 : x1 - x0;
      const P = (u, o) => [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o];
      const rect = (u0, u1, o0, o1) => { const a = P(u0, o0), b = P(u1, o1); return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) }; };
      // the plan, across the front: the office at one end, the drive-in bay next to it, the lift bay the rest
      const w = GAR.wall, oW = GAR.officeW, bW = GAR.bayW;
      const office = S.office ? [len - oW, len] : [0, oW];
      const bayA = S.office ? [len - oW - bW, len - oW] : [oW, oW + bW];
      const bayB = S.office ? [0, len - oW - bW] : [oW + bW, len];
      const bu = (bayA[0] + bayA[1]) / 2, door = [bu - GAR.doorW / 2, bu + GAR.doorW / 2];
      const g = {
        site: S, id: S.id, name: S.name, x0, x1, z0, z1, W, len, D, P, office, bayA, bayB, door,
        // (facing out of the building, toward the street)
        out: Math.atan2(W.nx, W.nz),
        tt: P(bu, -D / 2),                       // the turntable's centre
        doorPt: P(bu, 0), mouth: P(bu, 4.4),       // in the doorway; out on the street in front of it
        lift: P((bayB[0] + bayB[1]) / 2, -D * 0.55),
        bayRect: rect(bayA[0] + w, bayA[1] - w, -D + w, -w),
        doorBox: null, open: 1,
      };
      // what was there before: the old storefront (and whatever stood on its roof), the trees, lamps, benches and
      // parked cars in the footprint and in front of the door out to the curb
      const fp = { x0, x1, z0, z1 }, mouth = rect(door[0] - 1.2, door[1] + 1.2, 0, 8.5);
      this.clear(fp, mouth);
      // ---- what's solid ----
      const wb = (u0, u1, o0, o1, y0, y1, kind) => { const r = rect(u0, u1, o0, o1), b = { x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, h: y1, kind }; if (y0 > 0) b.y0 = y0; City.boxes.push(b); return b; };
      const H = GAR.H;
      // the back and the ends
      wb(0, len, -D, -D + w, 0, H, 'bldg');
      wb(0, w, -D, 0, 0, H, 'bldg');
      wb(len - w, len, -D, 0, 0, H, 'bldg');
      // the office: a closed room (its window and glass door on the front)
      wb(office[0], office[1], -D, 0, 0, H, 'bldg');
      // the wall between the drive-in bay and the lift bay
      const pu = S.office ? bayA[0] : bayA[1];
      wb(pu - w / 2, pu + w / 2, -D, 0, 0, H, 'bldg');
      // the front: the piers either side of the drive-in door, the wall over it, the door itself (out of the way while
      // it's up); the lift bay's opening behind a barrier at waist height
      const fu0 = Math.min(bayA[0], bayA[1]), fu1 = Math.max(bayA[0], bayA[1]);
      wb(fu0, door[0], -w, 0, 0, H, 'bldg');
      wb(door[1], fu1, -w, 0, 0, H, 'bldg');
      wb(door[0], door[1], -w, 0, GAR.doorH, H, 'over');
      g.doorBox = wb(door[0], door[1], -w * 0.6, -w * 0.4, 0, GAR.doorH, 'door');
      g.doorBox.dead = true;
      const lb = S.office ? [0, bayB[1]] : [bayB[0], len];
      wb(lb[0], lb[1], -w - 0.4, -w - 0.2, 0, 1.05, 'bldg');
      // the roof
      wb(0, len, -D, 0, GAR.CL, H + 0.6, 'over');
      this.list.push(g);
    }
    this.homeShop();
  },
  // (V64) your own workshop, at the west end of the car gallery at home: the same drive-in visit (the door comes
  // down, the menu), all of it at cost (a quarter off everything), and Ray does the repairs and the washing for
  // nothing. Its walls are in estateLayout; it's drawn in 04zz_mansion.js
  homeShop() {
    if (typeof EST === 'undefined' || !EST.work) return;
    const K = EST.work, A = EST.gallery, x0 = K.x0, x1 = K.x1, z0 = K.z0, z1 = K.z1;
    const W = wallFrame(x0, z1, x1, z1), len = W.len, D = z1 - z0;
    const P = (u, o) => [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o];
    const du = (K.door[0] + K.door[1]) / 2 - x0;
    const S = {
      id: 'home', name: 'Your workshop', sign: 'WORKSHOP', tag: 'AT HOME', r: [x0, x1, z0, z1], front: 'S', office: 0, home: true,
      spec: { sections: MS_SECTIONS.map(q => q.id) }, specName: 'everything, at cost',
      wall: '#efebe3', accent: '#b0161a', signBg: '#1c1e21', signFg: '#e8c88a', floor: '#3a3c40', show: null,
    };
    const g = {
      site: S, id: 'home', name: 'Your workshop', home: true, x0, x1, z0, z1, W, len, D, P, office: [0, 0], bayA: [du - 3, du + 3], bayB: [du + 3, len], door: [K.door[0] - x0, K.door[1] - x0],
      out: Math.atan2(W.nx, W.nz), tt: K.tt.slice(), doorPt: [x0 + du, z1], mouth: [x0 + du, z1 + 4.4], lift: K.tt.slice(),
      bayRect: { x0: K.tt[0] - 2.6, x1: K.tt[0] + 2.6, z0: K.tt[1] - 4.2, z1: K.tt[1] + 4.2 },
      doorBox: K.doorBox, open: 1,
    };
    this.list.push(g);
  },
  // clear the footprint (and the way in) of what the city put there
  clear(fp, mouth) {
    const inR = (x, z, r, m = 0) => x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m;
    const inAny = (x, z, m = 0) => inR(x, z, fp, m) || inR(x, z, mouth, m);
    const overlaps = (b, r) => b.x0 < r.x1 && b.x1 > r.x0 && b.z0 < r.z1 && b.z1 > r.z0;
    // the storefront it replaces: the building, its collision, the clutter on its roof
    for (let i = City.bldg.length - 1; i >= 0; i--) {
      const b = City.bldg[i];
      if (!overlaps(b, fp)) continue;
      City.bldg.splice(i, 1);
      const k = City.boxes.indexOf(b.box); if (k >= 0) City.boxes.splice(k, 1);
      for (let j = City.details.length - 1; j >= 0; j--) { const d = City.details[j]; if (overlaps(d, b)) City.details.splice(j, 1); }
      for (let j = City.beacons.length - 1; j >= 0; j--) { const d = City.beacons[j]; if (inR(d.x, d.z, b)) City.beacons.splice(j, 1); }
    }
    for (let i = City.boxes.length - 1; i >= 0; i--) { const b = City.boxes[i]; if (b.kind !== 'bldg' && (overlaps(b, fp) || overlaps(b, mouth))) City.boxes.splice(i, 1); }
    const dropCircle = (ref) => { const i = City.circles.findIndex(c => c.ref === ref); if (i >= 0) City.circles.splice(i, 1); };
    for (let i = City.trees.length - 1; i >= 0; i--) { const t = City.trees[i]; if (inAny(t.x, t.z, 1.2)) { dropCircle(t); City.trees.splice(i, 1); } }
    for (let i = City.small.length - 1; i >= 0; i--) { const s = City.small[i]; if (inAny(s.x, s.z, 0.8)) { const k = City.circles.indexOf(s.col); if (k >= 0) City.circles.splice(k, 1); else dropCircle(s); City.small.splice(i, 1); } }
    for (let i = City.lamps.length - 1; i >= 0; i--) { const l = City.lamps[i]; if (inAny(l.x, l.z, 0.8)) { const k = City.circles.indexOf(l.col); if (k >= 0) City.circles.splice(k, 1); else dropCircle(l); City.lamps.splice(i, 1); } }
    for (let i = City.parking.length - 1; i >= 0; i--) { const p = City.parking[i]; if (inAny(p.x, p.z, 2.5)) City.parking.splice(i, 1); }
    for (let i = City.circles.length - 1; i >= 0; i--) { const c = City.circles[i]; if (inAny(c.x, c.z, 0.3)) City.circles.splice(i, 1); }
    for (const key of ['shrubs', 'bougs', 'junk', 'richShrubs', 'containers', 'tanks', 'chimneys', 'cyls', 'details']) {
      const A = City[key]; if (!A) continue;
      for (let i = A.length - 1; i >= 0; i--) { const o = A[i], x = o.x !== undefined ? o.x : (o.x0 + o.x1) / 2, z = o.z !== undefined ? o.z : (o.z0 + o.z1) / 2; if (inAny(x, z, 0.5)) A.splice(i, 1); }
    }
    // (V61) a fence run that crosses the footprint or the way in is cut back to the parts outside them, each with its
    // collision. Before, only a run whose middle was inside went: a long one across a corner stood on inside the
    // garage, see-through, with its collision gone (Redline Foundry's turntable had one through it)
    const clip = (f, r, m) => {
      const dx = f.bx - f.ax, dz = f.bz - f.az;
      let t0 = 0, t1 = 1;
      for (const [p, q] of [[-dx, f.ax - (r.x0 - m)], [dx, (r.x1 + m) - f.ax], [-dz, f.az - (r.z0 - m)], [dz, (r.z1 + m) - f.az]]) {
        if (Math.abs(p) < 1e-9) { if (q < 0) return null; continue; }
        const t = q / p;
        if (p < 0) { if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
      }
      return t1 > t0 ? [t0, t1] : null;
    };
    {
      const F = City.fences, add = [];
      for (let i = F.length - 1; i >= 0; i--) {
        const f = F[i], len = Math.hypot(f.bx - f.ax, f.bz - f.az);
        let parts = [[0, 1]], cut = false;
        for (const r of [fp, mouth]) {
          const t = clip(f, r, 0.5);
          if (!t) continue;
          cut = true;
          parts = parts.flatMap(([a, b]) => { const o = []; if (t[0] > a) o.push([a, Math.min(b, t[0])]); if (t[1] < b) o.push([Math.max(a, t[1]), b]); return o; });
        }
        // (its collision went above if its box overlapped: what's left of it gets its own)
        const t = 0.07, bx = { x0: Math.min(f.ax, f.bx) - t, x1: Math.max(f.ax, f.bx) + t, z0: Math.min(f.az, f.bz) - t, z1: Math.max(f.az, f.bz) + t };
        if (!cut && !(overlaps(bx, fp) || overlaps(bx, mouth))) continue;
        F.splice(i, 1);
        for (const [a, b] of parts) if ((b - a) * len >= 0.3) add.push({ ax: f.ax + (f.bx - f.ax) * a, az: f.az + (f.bz - f.az) * a, bx: f.ax + (f.bx - f.ax) * b, bz: f.az + (f.bz - f.az) * b, h: f.h, kind: f.kind });
      }
      for (const f of add) {
        F.push(f);
        const t = 0.07;
        City.boxes.push({ x0: Math.min(f.ax, f.bx) - t, x1: Math.max(f.ax, f.bx) + t, z0: Math.min(f.az, f.bz) - t, z1: Math.max(f.az, f.bz) + t, h: CURB + f.h, kind: 'fence' });
      }
    }
    for (const key of ['lots', 'courts', 'pools', 'gardenWalls', 'gates']) {
      const A = City[key]; if (!A) continue;
      for (let i = A.length - 1; i >= 0; i--) {
        const o = A[i], x = o.x !== undefined ? o.x : o.x0 !== undefined ? (o.x0 + o.x1) / 2 : (o.ax + o.bx) / 2, z = o.z !== undefined ? o.z : o.z0 !== undefined ? (o.z0 + o.z1) / 2 : (o.az + o.bz) / 2;
        if (inAny(x, z, 1)) A.splice(i, 1);
      }
    }
  },
};
