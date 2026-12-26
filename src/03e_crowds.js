// ---------- who's near whom: people and cars sorted into squares by where they stand ----------
// (a busy street has hundreds of people and cars; asking each one about every other one costs more than
// the whole rest of the frame, so they're binned once a frame and only the nearby squares are asked)
// People go in 4 m squares, cars in 8 m squares, each by its own position (x, z). A list a query hands back
// can hold someone removed since the binning: callers skip .removed.
const Bins = {
  pc: 4, cc: 8,
  P: new Map(), C: new Map(), pUsed: [], cUsed: [],
  // how far the farthest-reaching car's body goes from its position (its footprint's radius plus the offset
  // of its middle), for queries that have to find every car touching a point
  carReach: 4,
  fill(M, used, list, c) {
    for (let i = 0; i < used.length; i++) used[i].length = 0;
    used.length = 0;
    // (squares nobody has stood in for a while are forgotten now and then, as the player travels)
    if (M.size > 6000) M.clear();
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      if (o.removed) continue;
      const k = Math.floor(o.x / c) * 65536 + Math.floor(o.z / c);
      let a = M.get(k);
      if (!a) { a = []; M.set(k, a); }
      if (!a.length) used.push(a);
      a.push(o);
    }
  },
  peds() { this.fill(this.P, this.pUsed, Peds.list, this.pc); },
  cars() {
    const L = Vehicles.list;
    this.fill(this.C, this.cUsed, L, this.cc);
    let r = 4;
    for (let i = 0; i < L.length; i++) { const v = L[i], R = v.radius + Math.abs(v.t.mo || 0); if (R > r) r = R; }
    this.carReach = r;
  },
  // the lists of the squares over the box [x0, x1] × [z0, z1], into out (each caller keeps its own out)
  box(M, c, x0, z0, x1, z1, out) {
    out.length = 0;
    const i0 = Math.floor(x0 / c), i1 = Math.floor(x1 / c), j0 = Math.floor(z0 / c), j1 = Math.floor(z1 / c);
    for (let i = i0; i <= i1; i++) {
      const b = i * 65536;
      for (let j = j0; j <= j1; j++) { const a = M.get(b + j); if (a !== undefined && a.length) out.push(a); }
    }
    return out;
  },
  pedsBox(x0, z0, x1, z1, out) { return this.box(this.P, this.pc, x0, z0, x1, z1, out); },
  carsBox(x0, z0, x1, z1, out) { return this.box(this.C, this.cc, x0, z0, x1, z1, out); },
  pedsNear(x, z, r, out) { return this.box(this.P, this.pc, x - r, z - r, x + r, z + r, out); },
  carsNear(x, z, r, out) { return this.box(this.C, this.cc, x - r, z - r, x + r, z + r, out); },
};

// ---------- how busy the city is ----------
// The Crowds setting scales the passers-by and the traffic (people, cars), on top of the hour's own rhythm
// (CityLife.pedK and carK). On a computer that can't keep up, the city eases off by itself: when the frames
// get slow and it's the game's own work making them slow (not the drawing, which the resolution takes care
// of), fewer people and cars are sent out, and more again once it's running smoothly.
const CROWD_LEVELS = { quiet: [0.6, 0.6], normal: [1, 1], busy: [2.8, 2.7], packed: [3.6, 3.5] };
const Crowds = {
  auto: 1, min: 0.45, calm: 0,
  lv() { return CROWD_LEVELS[Save.d.settings.crowds] || CROWD_LEVELS.busy; },
  pedK() { return this.lv()[0] * this.auto; },
  carK() { return this.lv()[1] * this.auto; },
  // once a second (DynRes.frame): the average frame time and the game's own update time in it
  judge(ft, simT) {
    if (ft > 1 / 44 && simT > ft * 0.42) {
      this.calm = 0;
      if (this.auto > this.min) this.auto = Math.max(this.min, this.auto - (ft > 1 / 30 ? 0.1 : 0.05));
      // (said once a session, the first time it eases off noticeably)
      if (this.auto < 0.8 && !this.told && typeof HUD !== 'undefined') { this.told = true; HUD.toast('Fewer people and cars about, to keep things smooth (Settings > People and traffic)'); }
    }
    else if (ft < 1 / 55) { if (++this.calm >= 4 && this.auto < 1) { this.calm = 0; this.auto = Math.min(1, this.auto + 0.04); } }
    else this.calm = 0;
  },
};
