// ============================================================
// Shops you can walk into. Every full shop unit along a street front is a real room: this works out where each
// one is (the same units, seeds and signs the facade shader paints), what kind of business it is and its hours,
// and cuts the room out of the building's collision: a front wall of glass with a door gap, the floors above as
// a box with a bottom, and the rest of the building solid.
// ============================================================

// the businesses on the signs: name, kind of room, opening and closing hour (a close past 24 runs past midnight)
const SHOP_SIGNS = [
  ['DONUTS', 'cafe', 5, 21], ['TACOS', 'restaurant', 9, 24], ['LIQUOR', 'store', 8, 26], ['PHARMACY', 'store', 8, 22],
  ['LAUNDROMAT', 'laundry', 6, 23], ['NAILS', 'salon', 10, 19], ['BARBER', 'salon', 9, 20], ['PAWN SHOP', 'store', 9, 19],
  ['THAI FOOD', 'restaurant', 11, 23], ['PIZZA', 'restaurant', 11, 25], ['BURGERS', 'restaurant', 10, 25], ['NIGHTCLUB', 'club', 21, 28],
  ['RECORDS', 'store', 11, 21], ['CAFE', 'cafe', 6, 19], ['BOBA TEA', 'cafe', 11, 22], ['CHECKS CASHED', 'office', 9, 19],
  ['MARKET', 'store', 7, 24], ['DENTAL', 'office', 8, 17], ['SPORTS BAR', 'bar', 11, 26], ['TATTOO', 'salon', 12, 24],
  ['YOGA', 'gym', 6, 21], ['BOOKS', 'store', 10, 21], ['FLOWERS', 'store', 8, 19], ['JUICE BAR', 'cafe', 7, 19],
  ['VINTAGE', 'clothes', 11, 20], ['AUTO PARTS', 'store', 8, 20], ['TIRES', 'store', 8, 19], ['BAKERY', 'cafe', 6, 18],
  ['KOREAN BBQ', 'restaurant', 11, 24], ['PHO', 'restaurant', 9, 22], ['SUSHI', 'restaurant', 11, 23], ['MEXICAN FOOD', 'restaurant', 10, 23],
  ['DELI', 'restaurant', 7, 20], ['WINE & SPIRITS', 'store', 10, 24], ['OPTICAL', 'office', 10, 19], ['CLEANERS', 'laundry', 7, 19],
  ['PUB', 'bar', 12, 26], ['MASSAGE', 'salon', 10, 22], ['GALLERY', 'gallery', 11, 19], ['THRIFT', 'clothes', 10, 20],
  ['SURF SHOP', 'clothes', 9, 19], ['BIKES', 'store', 10, 19], ['HARDWARE', 'store', 7, 20], ['PET SUPPLY', 'store', 9, 20],
  ['CHURROS', 'cafe', 10, 22], ['BURRITOS', 'restaurant', 8, 24], ['COFFEE', 'cafe', 6, 20], ['TAQUERIA', 'restaurant', 9, 26],
  ['PUPUSAS', 'restaurant', 9, 22], ['RAMEN', 'restaurant', 11, 24], ['BAGELS', 'cafe', 6, 15], ['SMOKE SHOP', 'store', 9, 24],
  ['CELL PHONES', 'store', 10, 20], ['LOUNGE', 'bar', 17, 26], ['FURNITURE', 'gallery', 10, 20], ['ARCADE', 'arcade', 12, 25],
  ['COMICS', 'store', 11, 20], ['DINER', 'restaurant', 0, 24], ['TAILOR', 'clothes', 9, 18], ['JEWELRY', 'jewelry', 10, 19],
  ['BEAUTY SUPPLY', 'store', 9, 20], ['NOODLES', 'restaurant', 11, 23], ['DIM SUM', 'restaurant', 9, 21], ['GYM', 'gym', 5, 24],
  // (past the 64 the facades paint: the gas stations' marts, open all hours; the drive-thru, six till one)
  ['MINI MART', 'store', 0, 24], ['COMET BURGER', 'restaurant', 6, 25],
];
const MART_SIGN = 64, DRIVE_SIGN = 65;
const SIGN_NAMES = SHOP_SIGNS.map(s => s[0]);
// what turns up where: the poor end of town and the money end each draw from 32 of the 64
const SIGN_POOR = [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 12, 15, 16, 18, 19, 25, 26, 31, 35, 36, 39, 42, 44, 45, 47, 48, 51, 52, 55, 57, 60, 63];
const SIGN_RICH = [8, 11, 13, 14, 17, 20, 21, 22, 23, 24, 27, 28, 29, 30, 32, 33, 34, 37, 38, 40, 41, 46, 49, 50, 53, 54, 56, 58, 59, 61, 62, 63];
const SHOP_KINDS = ['store', 'clothes', 'cafe', 'restaurant', 'bar', 'club', 'salon', 'laundry', 'gym', 'office', 'arcade', 'gallery', 'jewelry'];
// the window view the shader paints for each kind (0 goods, 1 clothes, 2 tables, 3 counter, 4 dark with neon, 5 washers)
const SHOP_VIEW = { store: 0, clothes: 1, cafe: 2, restaurant: 2, bar: 4, club: 4, salon: 3, laundry: 5, gym: 3, office: 3, arcade: 4, gallery: 3, jewelry: 3 };

// an integer hash that comes out the same in JS and in the shader (uint maths wraps the same as Math.imul)
function shopHash(a, b) {
  let h = (Math.imul(a, 0x9E3779B1) + Math.imul(b, 0x85EBCA77)) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D) >>> 0;
  h ^= h >>> 12; h = Math.imul(h, 0x297A2D39) >>> 0;
  h ^= h >>> 15;
  return h >>> 0;
}
const SHOP_GLSL = `
uint shopHash(uint a, uint b) {
  uint h = a * 0x9E3779B1u + b * 0x85EBCA77u;
  h ^= h >> 15u; h *= 0x2C1B3C6Du; h ^= h >> 12u; h *= 0x297A2D39u; h ^= h >> 15u;
  return h;
}
const uint SIGN_POOR[32] = uint[32](${SIGN_POOR.map(v => v + 'u').join(', ')});
const uint SIGN_RICH[32] = uint[32](${SIGN_RICH.map(v => v + 'u').join(', ')});
const vec2 SIGN_HOURS[64] = vec2[64](${SHOP_SIGNS.slice(0, 64).map(s => `vec2(${s[2].toFixed(1)}, ${s[3].toFixed(1)})`).join(', ')});
const float SIGN_VIEW[64] = float[64](${SHOP_SIGNS.slice(0, 64).map(s => SHOP_VIEW[s[1]].toFixed(1)).join(', ')});
uint signFor(uint h, uint wealth) { return wealth == 0u ? SIGN_POOR[h & 31u] : wealth >= 2u ? SIGN_RICH[h & 31u] : (h & 63u); }
bool shopOpenAt(uint idx, float hour) {
  vec2 oc = SIGN_HOURS[idx];
  if (oc.y - oc.x >= 23.9) return true;
  return oc.y <= 24.0 ? (hour >= oc.x && hour < oc.y) : (hour >= oc.x || hour < oc.y - 24.0);
}
`;
function shopOpenAt(idx, hour) {
  const o = SHOP_SIGNS[idx][2], c = SHOP_SIGNS[idx][3];
  if (c - o >= 23.9) return true;
  return c <= 24 ? hour >= o && hour < c : hour >= o || hour < c - 24;
}
// the facade's spare attribute (aF3.z) carries a wall's wealth and its building's shop seed: (wealth+1)*65536 + seed
const facadeExtra = (wealth, seed) => (wealth + 1) * 65536 + (seed & 0xffff);
const buildingShopSeed = b => Math.floor(b.seed * 65535) & 0xffff;

const Shops = {
  list: [],
  // ---- where the shops are, and the collision that lets you walk in ----
  layout() {
    this.list = [];
    const PIL = 0.42, DOOR_W = 1.15, FRONT = 0.25, CEIL = 3.25;
    for (const b of City.bldg) {
      if (!b.store || b.mat === 'glass' || b.mat === 'ware' || b.name) continue;
      const st = styleFor(b), t = b.tiers[0];
      const wealth = b.wealth !== undefined ? b.wealth : wealthAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2);
      const sseed = buildingShopSeed(b);
      const walls = [[t.x0, t.z1, t.x1, t.z1], [t.x1, t.z1, t.x1, t.z0], [t.x1, t.z0, t.x0, t.z0], [t.x0, t.z0, t.x0, t.z1]];
      const cands = [];
      walls.forEach(([ax, az, bx, bz], wi) => {
        const len = Math.hypot(bx - ax, bz - az);
        if (len <= 4) return;
        const nb = Math.max(1, Math.round(len / st.bay)), bW = len / nb;
        const W = wallFrame(ax, az, bx, bz);
        let party = 0;
        for (const f of [0.2, 0.5, 0.8]) if (neighbourHeight(b, lerp(ax, bx, f) + W.nx * 0.4, lerp(az, bz, f) + W.nz * 0.4) > 0) party++;
        if (party >= 2) return;
        const unitW = clamp(bW * 2, 4.6, 9);
        const nU = Math.floor(len / unitW + 0.001);
        const along = Math.abs(W.nz) > 0.5;   // a north or south wall
        const depthAvail = along ? t.z1 - t.z0 : t.x1 - t.x0;
        cands.push({ wi, W, len, unitW, nU, along, depthAvail });
      });
      // rooms go as deep as the building allows; two facing rows of shops share the depth
      const rooms = [];
      const order = cands.slice().sort((a, b) => (b.along - a.along) || (b.len - a.len));
      for (const c of order) {
        const opposite = cands.some(o => o !== c && o.wi === (c.wi + 2) % 4);
        const D = Math.min(9, opposite ? c.depthAvail / 2 - 0.25 : c.depthAvail - 1.0);
        if (D < 4) continue;
        for (let ui = 0; ui < c.nU; ui++) {
          const u0 = ui * c.unitW, u1 = u0 + c.unitW;
          const ru0 = u0 + PIL, ru1 = u1 - PIL;
          const W = c.W;
          const P = (u, o) => [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o];
          const a = P(ru0, 0), bb = P(ru1, -D);
          const rect = { x0: Math.min(a[0], bb[0]), x1: Math.max(a[0], bb[0]), z0: Math.min(a[1], bb[1]), z1: Math.max(a[1], bb[1]) };
          if (rooms.some(r => rect.x0 < r.rect.x1 + 0.3 && rect.x1 > r.rect.x0 - 0.3 && rect.z0 < r.rect.z1 + 0.3 && rect.z1 > r.rect.z0 - 0.3)) continue;
          const h = shopHash(ui, sseed);
          const idx = wealth === 0 ? SIGN_POOR[h & 31] : wealth >= 2 ? SIGN_RICH[h & 31] : h & 63;
          const [name, kind] = SHOP_SIGNS[idx];
          const dU0 = ru1 - DOOR_W, dU1 = ru1, dU = (dU0 + dU1) / 2;
          const out = P(dU, 0.9), inn = P(dU, -1.0), door = P(dU, 0);
          const cut0 = P(ru0, 0.06), cut1 = P(ru1, -0.06);
          rooms.push({
            id: this.list.length + rooms.length, b, wi: c.wi, W, ui, u0, u1, ru0, ru1, D, ceil: CEIL, gH: 4.5, wealth, h, rs: (h >>> 8) / 16777216, idx, name, kind,
            rect, dU0, dU1, door: { x: door[0], z: door[1] }, out: { x: out[0], z: out[1] }, inn: { x: inn[0], z: inn[1] },
            face: Math.atan2(-W.nx, -W.nz),   // heading of someone walking in
            cut: { x0: Math.min(cut0[0], cut1[0]), x1: Math.max(cut0[0], cut1[0]), z0: Math.min(cut0[1], cut1[1]), z1: Math.max(cut0[1], cut1[1]) },
          });
        }
      }
      if (!rooms.length) continue;
      // swap the building's one solid box for the rest of the building around the rooms ...
      const bi = City.boxes.indexOf(b.box);
      if (bi >= 0) City.boxes.splice(bi, 1);
      for (const r of carveBoxes({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1 }, rooms.map(r => r.rect))) City.boxes.push({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, h: b.h, kind: 'bldg' });
      // ... and give each room its front, its door and the floors above it
      for (const r of rooms) {
        const W = r.W;
        const P = (u, o) => [W.ax + W.tx * u + W.nx * o, W.az + W.tz * u + W.nz * o];
        const wb = (u0, u1, o0, o1, y0, y1, kind) => {
          const a = P(u0, o0), c = P(u1, o1);
          const box = { x0: Math.min(a[0], c[0]), x1: Math.max(a[0], c[0]), z0: Math.min(a[1], c[1]), z1: Math.max(a[1], c[1]), h: y1, kind };
          if (y0 > 0) box.y0 = y0;
          City.boxes.push(box);
          return box;
        };
        wb(r.ru0, r.dU0, -FRONT, 0, 0, b.h, 'bldg');                 // the shop window (and the wall above it)
        wb(r.dU0, r.dU1, -FRONT, 0, 2.6, b.h, 'over');               // over the door
        r.doorBox = wb(r.dU0, r.dU1, -0.12, 0, 0, 2.6, 'door');       // the door itself: shut when the shop is
        r.doorBox.dead = true;
        wb(r.ru0, r.ru1, -r.D, -FRONT, CEIL, b.h, 'over');          // the ceiling, and the floors upstairs
        r.floorY = CURB + 0.02;
      }
      this.list.push(...rooms);
    }
    this.list.forEach((s, i) => { s.id = i; });
    // a few of the offices are bank branches
    Banks.layout(this.list);
    Casino.layout(this.list);
    // the gas stations' mini marts, last (so nothing before them is numbered differently)
    for (const st of City.stations) { const m = martShop(st); m.id = this.list.length; st.shop = m; this.list.push(m); }
    for (const D of City.driveThrus) { const m = driveShop(D); m.id = this.list.length; D.shop = m; this.list.push(m); }
  },
  open(s, hour = Time.hour) { if (s.kind === 'casino') return true; if (s.kind === 'bank' && Banks.closed(s)) return false; return shopOpenAt(s.idx, hour); },
  // the shop whose room contains a point
  at(x, z) {
    for (const s of this.list) { const r = s.rect; if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return s; }
    return null;
  },
  // the shops with their door within rad of (x, z), in the list's order. (Asked every frame or so by the people and
  // the city's life: the doors are listed by 80 m cell, made the first time and again whenever the list grows, so
  // only the cells round the point are looked at instead of all two thousand shops.)
  near(x, z, rad, out = []) {
    out.length = 0;
    const L = this.list, C = 80;
    // (a wide search looks at them all)
    if (rad > 600) { for (const s of L) if (d2(x, z, s.door.x, s.door.z) < rad * rad) out.push(s); return out; }
    if (this._cl !== L || this._cn !== L.length) {
      this._cl = L; this._cn = L.length; this._cells = new Map();
      L.forEach((s, i) => { const k = Math.floor(s.door.x / C) * 65536 + Math.floor(s.door.z / C); let a = this._cells.get(k); if (!a) this._cells.set(k, a = []); a.push(i); });
    }
    const r2 = rad * rad, idx = this._idx || (this._idx = []);
    idx.length = 0;
    for (let i = Math.floor((x - rad) / C); i <= Math.floor((x + rad) / C); i++) for (let j = Math.floor((z - rad) / C); j <= Math.floor((z + rad) / C); j++) {
      const a = this._cells.get(i * 65536 + j);
      if (a) for (const n of a) if (d2(x, z, L[n].door.x, L[n].door.z) < r2) idx.push(n);
    }
    if (idx.length > 1) idx.sort((p, q) => p - q);
    for (const n of idx) out.push(L[n]);
    return out;
  },
  // the farthest any shop's spot outside (out) is from its door: a search by the spots outside within r looks
  // through Shops.near(x, z, r + gap())
  gap() {
    if (this._gl !== this.list || this._gn !== this.list.length) { this._gl = this.list; this._gn = this.list.length; this._gap = 0; for (const s of this.list) this._gap = Math.max(this._gap, Math.hypot(s.out.x - s.door.x, s.out.z - s.door.z)); }
    return this._gap + 0.5;
  },
};

// a rectangle minus some rectangles inside it, as a few boxes (rows of cells, merged down the rows)
function carveBoxes(fp, holes) {
  const xs = [fp.x0, fp.x1], zs = [fp.z0, fp.z1];
  for (const h of holes) { xs.push(clamp(h.x0, fp.x0, fp.x1), clamp(h.x1, fp.x0, fp.x1)); zs.push(clamp(h.z0, fp.z0, fp.z1), clamp(h.z1, fp.z0, fp.z1)); }
  const uniq = a => a.sort((p, q) => p - q).filter((v, i) => i === 0 || v - a[i - 1] > 1e-6);
  const X = uniq(xs), Z = uniq(zs);
  const solid = (i, j) => {
    const cx = (X[i] + X[i + 1]) / 2, cz = (Z[j] + Z[j + 1]) / 2;
    return !holes.some(h => cx > h.x0 && cx < h.x1 && cz > h.z0 && cz < h.z1);
  };
  const out = [];
  let prev = [];
  for (let j = 0; j + 1 < Z.length; j++) {
    const runs = [];
    for (let i = 0; i + 1 < X.length; i++) {
      if (!solid(i, j)) continue;
      if (runs.length && runs[runs.length - 1].i1 === i) runs[runs.length - 1].i1 = i + 1;
      else runs.push({ i0: i, i1: i + 1 });
    }
    const next = [];
    for (const r of runs) {
      const p = prev.find(q => q.i0 === r.i0 && q.i1 === r.i1);
      if (p) { p.box.z1 = Z[j + 1]; next.push(p); }
      else { const box = { x0: X[r.i0], x1: X[r.i1], z0: Z[j], z1: Z[j + 1] }; out.push(box); next.push({ i0: r.i0, i1: r.i1, box }); }
    }
    prev = next;
  }
  return out;
}
