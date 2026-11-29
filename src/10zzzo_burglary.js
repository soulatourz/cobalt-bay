// ============================================================
// V216: burglary in Northridge. From ten at night till five in the morning a few of the Northridge houses (a new
// handful each night, spread out across the hills; small ones on the map) are worth a look: lights out, the family
// asleep, or away for the weekend. Walk up to one and you case it: dark or not, a car in the drive or not, an alarm
// box on the wall or not.
// In at the back door or a ground-floor window: pick it (a short timing game, quiet; a slip scrapes, three and the
// pick snaps) or force it (quick, and loud). Inside, the house is built for real within its own walls (a hall, a
// living room, a kitchen, a bedroom; a study and a dining room in the wider houses, the stairs up in a two-storey
// house, the garage shut off), lights off, the moon through the windows, and taken down again when you leave.
// The noise meter: walking about makes some, running a lot, bumping into things, smashing, vaulting and dropping
// things more; crouched, next to none. Past the house's threshold someone wakes: a light goes on, they come down
// with a flashlight to look, and if they find you they call the police (two bars; a mask means they can't describe
// you), some of them come at you, a few with a gun. Nothing found and they go back to bed (and sleep lighter).
// The richer houses have an alarm: a panel inside the front door, twenty seconds to key in the code it flashes, or it
// goes off and the alarm company calls it in. Half past five and the house wakes up anyway.
// The take: cash and jewellery in the drawers (straight into your pockets), small electronics (in your pockets, up to
// a point), and the big things (the TV, a painting) carried in both hands, slowly, out to a car's trunk (more room in
// a van). The pawn shops fence it: at the counter by day (Loot's pawn panel, wrapped here so the house goods come
// first), at the door after hours for less; hot goods (taken in the last twelve hours) fetch less. Houses done, the
// take and the best haul are kept in the save.
// ============================================================
const BURGLARY = {
  from: 22, to: 5, dawn: 5.5, n: 8, sep: 240, nearR: 650,
  e: 0.16, t: 0.12, door: 0.95,
  // what makes noise: a second of it (walking, running, creeping), or once (the rest)
  noise: { walk: 9, sprint: 34, crouch: 1.2, decay: 5, bump: 14, vault: 10, miss: 10, snap: 16, kick: 48, smash: 58, take: 2, lift: 5, search: 4, drop: 38, shot: 120 },
  pins: [3, 4], zone: [0.17, 0.12], sweep: [0.8, 1.1],
  alarmT: 20, ringT: 75, callT: [3.5, 6], search: 4.2,
  pockets: 4, carryTop: 2.2,
  hotH: 12, rate: [0.3, 0.45], nightK: 0.8,
  items: {
    tv: { name: 'TV', v: [600, 1500], bulk: 4, big: true },
    painting: { name: 'painting', v: [600, 2400], bulk: 3, big: true },
    laptop: { name: 'laptop', v: [500, 1300], bulk: 2 },
    console: { name: 'games console', v: [250, 450], bulk: 2 },
    camera: { name: 'camera', v: [300, 900], bulk: 1 },
    tablet: { name: 'tablet', v: [200, 600], bulk: 1 },
  },
  jewels: [['gold chain', 300, 1400], ['silver bracelet', 120, 450], ['pair of pearl earrings', 200, 900], ['diamond pendant', 600, 2400], ['gold watch', 500, 2200], ['pair of cufflinks', 150, 600], ['sapphire ring', 400, 1800], ['charm bracelet', 150, 500]],
  // how much a trunk takes (a TV is 4, a painting 3, a laptop 2): by the body
  trunk: { van: 16, pickup: 12, boxtruck: 20, suv: 9, sports: 3, super: 3, hyper: 2, wedge: 3, teardrop: 3, coupe: 4, muscle: 5, hatch: 5 },
  lines: {
    wake: ['Hello? Is someone down there?', 'Who\'s there?', 'Hello? ... Hello?', 'Is somebody in the house?'],
    search: ['I know I heard something.', 'If someone\'s in here, I\'m calling the police.', 'Hello? I can hear you.', 'Who\'s there? Show yourself.'],
    giveUp: ['Huh. Must have been the cat.', 'Nothing. I\'m hearing things.', 'Back to bed, then.'],
    spotted: ['Hey! Get out of my house!', 'Who are you?! Get out!', 'Oh my God. Get out of here!'],
    armed: ['Don\'t move! I have a gun!', 'Get out of my house or I\'ll shoot!'],
    tough: ['Wrong house, pal.', 'You picked the wrong house!'],
    call: ['Police? There\'s someone in my house!', 'Yes, a break-in, right now. Please hurry!'],
    alarm: ['The alarm! Somebody\'s in the house!', 'What is that? Who set off the alarm?'],
    dawn: ['Morning... wait. Who are you?!', 'What the... who are you?'],
  },
};
// (the police: a break-in called in by whoever was home, a neighbour or the alarm company: two bars)
CRIMES.burglary = [1, 2, 1];
const Burglary = {
  ready: false, all: [], cands: [], nightId: -99, cur: null, room: null, inside: false, carry: null, mini: null,
  camIn: 0, cineOn: false, t: 0, hudT: 0, el: null, chip: null, mats: null, U: null, wasOver: false,
  S() { const d = Save.d; return d.burglary || (d.burglary = { houses: 0, take: 0, best: 0, fenced: 0, pockets: [], done: {} }); },
  hours() { return (Save.d.day || 0) * 24 + Time.hour; },
  isNight(h = Time.hour) { return h >= BURGLARY.from || h < BURGLARY.to; },
  // (past midnight it's still last night)
  nightOf() { return (Save.d.day || 0) - (Time.hour < 12 ? 1 : 0); },
  init() {
    for (const h of City.houses) {
      if (!h.front || h.x1 - h.x0 < 8 || h.z1 - h.z0 < 7.4) continue;
      const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2;
      if (districtAt(cx, cz) !== 'N' || (typeof inEstate === 'function' && inEstate(cx, cz))) continue;
      this.all.push(h);
    }
    // the pawn shops fence it: by day at the counter (Loot's own panel, with the house goods on it)
    if (typeof Loot !== 'undefined') {
      const t0 = Loot.pawnText, o0 = Loot.pawnOpen, self = this;
      Loot.pawnText = function () { const L = self.fenceable(); return L.length ? `Sell the house goods (${fmtMoney(self.offerAll(L, false))})` : t0.call(this); };
      Loot.pawnOpen = function () { if (self.fenceable().length) { self.fenceMenu(false, () => o0.call(Loot)); return; } o0.call(this); };
    }
    this.hudInit();
    this.ready = true;
  },
  // ---------- the houses: a frame for each (u along the front, v in from it), its doors, the facade's bays ----------
  frame(h) { return h.front > 0 ? { ox: h.x0, oz: h.z1, tx: 1, tz: 0, nx: 0, nz: -1 } : { ox: h.x1, oz: h.z0, tx: -1, tz: 0, nx: 0, nz: 1 }; },
  W(C, u, v) { const F = C.F; return [F.ox + F.tx * u + F.nx * v, F.oz + F.tz * u + F.nz * v]; },
  L(C, x, z) { const F = C.F, dx = x - F.ox, dz = z - F.oz; return [dx * F.tx + dz * F.tz, dx * F.nx + dz * F.nz]; },
  A(C, u0, u1, v0, v1) { const a = this.W(C, u0, v0), b = this.W(C, u1, v1); return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) }; },
  // the heading in the world of a direction in the house's frame
  H(C, du, dv) { const F = C.F; return Math.atan2(F.tx * du + F.nx * dv, F.tz * du + F.nz * dv); },
  doorU(h) {
    if (h.doorU !== undefined) return h.doorU;
    const zf = h.front > 0 ? h.z1 : h.z0, pz = zf + h.front * 0.6;
    const q = (World.housePorches || []).find(p => Math.abs(p.z - pz) < 0.05 && p.x > h.x0 - 0.01 && p.x < h.x1 + 0.01);
    return q ? (h.front > 0 ? q.x - h.x0 : h.x1 - q.x) : (h.x1 - h.x0) / 2;
  },
  // (the facade's bays, as buildHouse picks its style: the same random stream, the same first draws)
  bay(h) {
    const R = mulberry32(((h.x0 * 73856093) ^ (h.z0 * 19349663)) >>> 0), r = R();
    let kind = r < 0.45 ? 'spanish' : r < 0.8 ? 'ranch' : 'craftsman';
    if (h.style === 'villa') kind = 'spanish';
    if (h.style === 'modern') kind = 'modern';
    if (h.style === 'bungalow' && kind === 'craftsman' && R() < 0.5) kind = 'ranch';
    return kind === 'modern' ? FSTYLES.modernHouse : kind === 'craftsman' || (kind === 'ranch' && R() < 0.4) ? FSTYLES.houseSiding : FSTYLES.house;
  },
  // the facade's windows (every floor, every wall) as buildHouse lays them out: the same stream to the window sizes,
  // then a window centred in each bay, from the sill up; none by the front door or over the garage door
  facadeWins(C) {
    const h = C.h, R = mulberry32(((h.x0 * 73856093) ^ (h.z0 * 19349663)) >>> 0), r = R();
    let kind = r < 0.45 ? 'spanish' : r < 0.8 ? 'ranch' : 'craftsman';
    if (h.style === 'villa') kind = 'spanish';
    if (h.style === 'modern') kind = 'modern';
    if (h.style === 'bungalow' && kind === 'craftsman' && R() < 0.5) kind = 'ranch';
    const S = kind === 'modern' ? FSTYLES.modernHouse : kind === 'craftsman' || (kind === 'ranch' && R() < 0.4) ? FSTYLES.houseSiding : FSTYLES.house;
    R();                                                    // (the paint)
    if ((h.wealth !== undefined ? h.wealth : wealthAt(C.cx, C.cz)) === 0) R();
    R(); R();                                               // (the seed, the front door)
    const ww = lerp(S.ww[0], S.ww[1], R()), wh = lerp(S.wh[0], S.wh[1], R());
    const floors = h.wallH > 5 ? 2 : 1, fH = h.wallH / floors, out = [];
    for (const side of ['front', 'back', 'left', 'right']) {
      const len = side === 'front' || side === 'back' ? C.W : C.D, nb = Math.max(1, Math.round(len / S.bay)), bW = len / nb;
      for (let fi = 0; fi < floors; fi++) for (let k = 0; k < nb; k++) {
        let a = k * bW + (0.5 - ww / 2) * bW, b = k * bW + (0.5 + ww / 2) * bW;
        if (side === 'front' && fi === 0) {
          if (a < C.doorU + 1.1 && b > C.doorU - 1.1) { if (a > C.doorU - 1.1) a = C.doorU + 1.1; else b = Math.min(b, C.doorU - 1.1); }
          if (h.garageU && a < h.garageU + 3.4 && b > h.garageU - 3.4) continue;
          if (b - a < 0.25) continue;
        }
        out.push({ side, fi, a, b, y0: fi * fH + S.sill * fH, y1: fi * fH + (S.sill + wh) * fH });
      }
    }
    return out;
  },
  // ---------- tonight's houses ----------
  pickNight(id) {
    this.releaseAll();
    this.nightId = id;
    const R = mulberry32(brainHash('burglary:' + id)), S = this.S(), Pl = Player, K = BURGLARY;
    const idx = this.all.map((h, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const out = [];
    const add = i => {
      if (out.some(c => c.i === i)) return;
      if (S.done[i] !== undefined && id - S.done[i] < 7) return;
      const h = this.all[i], cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2;
      if (out.some(c => d2(c.cx, c.cz, cx, cz) < K.sep * K.sep)) return;
      out.push(this.mkCand(h, i, id));
    };
    // (a few near where you are, the rest anywhere in Northridge)
    for (const i of idx) { if (out.length >= 3) break; const h = this.all[i]; if (d2((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2, Pl.x, Pl.z) < K.nearR * K.nearR) add(i); }
    for (const i of idx) { if (out.length >= K.n) break; add(i); }
    this.cands = out;
  },
  mkCand(h, i, id) {
    const R = mulberry32(brainHash(`house:${id}:${i}`)), rich = h.wealth === 2, wd = (((Save.d.day || 0) % 7) + 7) % 7, wkend = wd === 4 || wd === 5;
    const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2;
    const C = { h, i, id, seed: brainHash(`plan:${i}`), rich, F: this.frame(h), W: h.x1 - h.x0, D: h.z1 - h.z0, two: h.wallH > 5, cx, cz, y: groundHeight(cx, cz) };
    C.home = R() > (wkend ? 0.45 : 0.25);
    C.alarm = rich ? R() < 0.9 : R() < (C.home ? 0.22 : 0.4);
    C.armed = C.home && R() < (rich ? 0.3 : 0.2);
    C.tough = C.home && !C.armed && R() < 0.35;
    C.sleep = lerp(0.8, 1.3, R());
    C.fem = R() < 0.5;
    C.doorU = this.doorU(h);
    C.label = districtName(cx, cz);
    C.st = { opened: {}, entered: false, noise: 0, woke: false, alarm: C.alarm ? 'set' : 'none', alarmT: 0, ringT: 0, ringBeep: 0, beep: 0, haul: 0, counted: false, lights: 0, lightK: 0, dawn: false, neigh: -1, callT: 0, reported: false, heard: null };
    // the drive: kept for the family's car (or kept empty, if they're away)
    const zf = h.front > 0 ? h.z1 : h.z0;
    let best = null, bd = 1e9;
    for (const s of City.parking) {
      if (s.kind !== 'drive' || s.x < h.x0 - 8 || s.x > h.x1 + 8 || Math.abs(s.z - zf) > 12 || s.tag) continue;
      const dd = Math.abs(s.x - cx); if (dd < bd) { bd = dd; best = s; }
    }
    if (best) { C.drive = best; best.tag = 'burg'; }
    return C;
  },
  releaseAll() {
    for (const C of this.cands) {
      if (C === this.cur && this.inside) continue;
      if (C.drive && C.drive.tag === 'burg') C.drive.tag = null;
      this.dropExt(C);
    }
    this.cands = this.cands.filter(C => C === this.cur && this.inside);
  },
  // ---------- the plan of a house: its rooms, walls, doors, windows, furniture and what's worth taking ----------
  plan(C) {
    if (C.plan) return C.plan;
    const K = BURGLARY, e = K.e, t = K.t, W = C.W, D = C.D, R = mulberry32(C.seed), rich = C.rich, h = C.h, S = this.bay(h);
    const fh = C.two ? h.wallH / 2 : h.wallH, ceil = clamp(fh - 0.3, 2.6, 3.25);
    const vs = clamp(D * lerp(0.5, 0.58, R()), 3.8, D - 3.8), b0 = vs + t, b1 = D - e;
    const rooms = [], doors = [];
    const mk = (kind, u0, u1, v0, v1) => { const r = { id: rooms.length, kind, u0, u1, v0, v1, doors: [] }; rooms.push(r); return r; };
    // the front rooms: the garage (the big houses with one), the hall at the front door, a living room, a dining room
    let fx0 = e, fx1 = W - e, gar = null;
    if (h.garageU) { const g = h.garageU; if (g < W / 2) { gar = [e, Math.min(W - 8, g + 3.0)]; fx0 = gar[1] + t; } else { gar = [Math.max(8, g - 3.0), W - e]; fx1 = gar[0] - t; } }
    const du = clamp(C.doorU, fx0 + 0.8, fx1 - 0.8), hw = C.two ? (rich ? 3.3 : 2.7) : rich ? 3.0 : 2.4;
    let h0 = clamp(du - hw / 2, fx0, fx1 - hw), h1 = h0 + hw;
    if (h0 - fx0 < 2.9) h0 = fx0;
    if (fx1 - h1 < 2.9) h1 = fx1;
    const hall = mk('hall', h0, h1, e, vs);
    const sides = [];
    if (h0 > fx0) sides.push([fx0, h0 - t]);
    if (h1 < fx1) sides.push([h1 + t, fx1]);
    if (!sides.length) { h1 = h0 + hw; sides.push([h1 + t, fx1]); hall.u1 = h1; }
    sides.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]));
    const living = mk('living', sides[0][0], sides[0][1], e, vs);
    const dining = sides[1] ? mk('dining', sides[1][0], sides[1][1], e, vs) : null;
    const garage = gar ? mk('garage', gar[0], gar[1], e, vs) : null;
    // the back rooms: the kitchen behind the living room, the bedroom at the other end (a study between, if there's room)
    const livL = (living.u0 + living.u1) / 2 < W / 2, bw = W - 2 * e, kw = clamp(bw * 0.4, 3.2, 5.4), rest = bw - kw - t, backs = [['kitchen', kw]];
    if (rest > 7.6) { const sw = clamp(rest * 0.42, 2.8, 4.2); backs.push(['study', sw], ['bedroom', rest - sw - t]); } else backs.push(['bedroom', rest]);
    let bu = livL ? e : W - e;
    const back = backs.map(([kind, w]) => { const r = livL ? mk(kind, bu, bu + w, b0, b1) : mk(kind, bu - w, bu, b0, b1); bu = livL ? bu + w + t : bu - w - t; return r; });
    const kitchen = back[0], bedroom = back[back.length - 1], study = back.length > 2 ? back[1] : null;
    // the stairs up (a two-storey house): along the side of the hall, climbing to the back
    let stairs = null;
    if (C.two) {
      const L = Math.min(3.6, vs - e - 2.3);
      if (L >= 2.0) { const right = h1 - du > du - h0, sw = 0.95; stairs = { u0: right ? h1 - sw : h0, u1: right ? h1 : h0 + sw, v0: vs - L, v1: vs, n: 13 }; stairs.foot = [(stairs.u0 + stairs.u1) / 2, stairs.v0 - 0.55]; }
    }
    // the doorways: { a, b, axis ('u': in a wall along u, 'v': along v), w0..w1 (the wall's thickness), c (the middle) }
    const door = (a, b, axis, w0, w1, c) => { const d = { a, b, axis, w0, w1, c, w: K.door }; doors.push(d); a.doors.push(d); b.doors.push(d); return d; };
    const fr = [living, hall, dining, garage].filter(Boolean).sort((a, b) => a.u0 - b.u0), fparts = [];
    for (let i = 0; i + 1 < fr.length; i++) {
      const A = fr[i], Bq = fr[i + 1], w = { u0: A.u1, u1: Bq.u0 };
      fparts.push(w);
      if (A !== garage && Bq !== garage) door(A, Bq, 'v', w.u0, w.u1, stairs ? e + 1.4 : clamp(vs * 0.55, e + 0.9, vs - 0.9));
    }
    const ov = (A, Bq) => [Math.max(A.u0, Bq.u0), Math.min(A.u1, Bq.u1)];
    for (const Bk of back) {
      let [a, b] = ov(hall, Bk);
      if (stairs) { if (stairs.u0 > hall.u0 + 0.1) b = Math.min(b, stairs.u0); else a = Math.max(a, stairs.u1); }
      if (b - a >= 1.4) door(hall, Bk, 'u', vs, b0, (a + b) / 2);
    }
    { const [a, b] = ov(living, kitchen); if (b - a >= 1.4) door(living, kitchen, 'u', vs, b0, (a + b) / 2); }
    const bs = back.slice().sort((a, b) => a.u0 - b.u0), bparts = [];
    for (let i = 0; i + 1 < bs.length; i++) bparts.push({ u0: bs[i].u1, u1: bs[i + 1].u0, A: bs[i], B: bs[i + 1] });
    for (const Bk of back) {
      if (Bk.doors.length) continue;
      const F = [living, dining, hall].filter(Boolean).map(F => [F, ov(F, Bk)]).filter(([, o]) => o[1] - o[0] >= 1.4)[0];
      if (F) { door(F[0], Bk, 'u', vs, b0, (F[1][0] + F[1][1]) / 2); continue; }
      const p = bparts.find(p => p.A === Bk || p.B === Bk);
      if (p) door(p.A, p.B, 'v', p.u0, p.u1, (b0 + b1) / 2);
    }
    // the walls: the outside ones (just inside the facade), the partitions with their doorways (a lintel over each)
    const walls = [];
    walls.push({ u0: 0.02, u1: W - 0.02, v0: 0.02, v1: e }, { u0: 0.02, u1: W - 0.02, v0: D - e, v1: D - 0.02 }, { u0: 0.02, u1: e, v0: e, v1: D - e }, { u0: W - e, u1: W - 0.02, v0: e, v1: D - e });
    const run = (axis, f0, f1, from, to) => {
      const gaps = doors.filter(d => d.axis === axis && Math.abs(d.w0 - f0) < 0.01).map(d => [d.c - d.w / 2, d.c + d.w / 2]).sort((a, b) => a[0] - b[0]);
      const seg = (a, b, y0) => { if (b - a < 0.02) return; walls.push(axis === 'u' ? { u0: a, u1: b, v0: f0, v1: f1, y0 } : { u0: f0, u1: f1, v0: a, v1: b, y0 }); };
      let s = from;
      for (const [g0, g1] of gaps) { seg(s, g0); seg(g0, g1, 2.08); s = g1; }
      seg(s, to);
    };
    run('u', vs, b0, e, W - e);
    for (const w of fparts) run('v', w.u0, w.u1, e, vs);
    for (const p of bparts) run('v', p.u0, p.u1, b0, b1);
    // the back door: in the kitchen's back wall, where the facade has wall between two windows
    const nbB = Math.max(1, Math.round(W / S.bay)), bWB = W / nbB;
    let bdu = (kitchen.u0 + kitchen.u1) / 2, bd = 1e9;
    for (let k = 1; k < nbB; k++) { const x = k * bWB; if (x < kitchen.u0 + 0.75 || x > kitchen.u1 - 0.75) continue; if (Math.abs(x - (kitchen.u0 + kitchen.u1) / 2) < bd) { bd = Math.abs(x - (kitchen.u0 + kitchen.u1) / 2); bdu = x; } }
    // the windows (one a bay, ground floor, as the facade has them), but not over a door, a partition or the garage
    const wins = [], modern = S === FSTYLES.modernHouse;
    for (const side of ['front', 'back', 'left', 'right']) {
      const len = side === 'front' || side === 'back' ? W : D, nb = Math.max(1, Math.round(len / S.bay)), bW = len / nb, ww = Math.min(bW * lerp(S.ww[0], S.ww[1], 0.5), 2.6);
      for (let k = 0; k < nb; k++) {
        const c = (k + 0.5) * bW, a = c - ww / 2 - 0.12, b = c + ww / 2 + 0.12;
        if (side === 'front' && ((a < du + 0.6 && b > du - 0.6) || (gar && b > gar[0] && a < gar[1]) || fparts.some(p => a < p.u1 && b > p.u0))) continue;
        if (side === 'back' && ((a < bdu + 0.7 && b > bdu - 0.7) || bparts.some(p => a < p.u1 && b > p.u0))) continue;
        if ((side === 'left' || side === 'right') && (a < b0 && b > vs)) continue;
        if (side === 'left' && gar && gar[0] < W / 2 && a < vs) continue;
        if (side === 'right' && gar && gar[0] > W / 2 && a < vs) continue;
        wins.push({ side, c, w: ww, y0: modern ? 0.45 : 0.9, y1: modern ? Math.min(ceil - 0.25, 2.55) : 2.15 });
      }
    }
    // the ways in: the back door, a side window (the bedroom's, or the front room's at that end), the front door (out only)
    const free = (u, v) => { const [x, z] = this.W(C, u, v); return pointFree(x, z, 0.42) && !onRoad(x, z) && Math.abs(groundHeight(x, z) - C.y) < 0.45; };
    const entries = [];
    {
      let u = bdu;
      for (const du2 of [0, 0.5, -0.5]) if (free(bdu + du2, D + 0.75)) { u = bdu + du2; break; }
      entries.push({ kind: 'back', name: 'Back door', u, out: [u, D + 0.75], in: [u, D - e - 0.8], dout: [0, 1], room: kitchen });
    }
    {
      const left = bedroom.u0 < W / 2, side = left ? 'left' : 'right', uo = left ? -0.75 : W + 0.75, ui = left ? e + 0.85 : W - e - 0.85;
      const cand = wins.filter(w => w.side === side).sort((a, b) => b.c - a.c);
      for (const w of cand) { if (free(uo, w.c)) { w.entry = true; entries.push({ kind: 'win', name: 'Window', u: left ? 0 : W, v: w.c, out: [uo, w.c], in: [ui, w.c], dout: [left ? -1 : 1, 0], room: this.roomIn(rooms, ui, w.c), win: w }); break; } }
    }
    entries.push({ kind: 'front', name: 'Front door', u: du, out: [du, -0.95], in: [du, e + 0.8], dout: [0, -1], room: hall });
    // the alarm panel inside the front door; the box on the front of the house
    const pu = clamp(du + (du - hall.u0 > hall.u1 - du ? -0.9 : 0.9), hall.u0 + 0.3, hall.u1 - 0.3);
    const panel = { u: pu, use: [pu, e + 0.7] };
    let alarmU = clamp(du + 1.7, 0.8, W - 0.8);
    if ((gar && alarmU > gar[0] - 0.5 && alarmU < gar[1] + 0.5) || wins.some(w => w.side === 'front' && Math.abs(w.c - alarmU) < w.w / 2 + 0.3)) alarmU = clamp(du - 1.7, 0.8, W - 0.8);
    // ----- the furniture: against the walls, clear of the doorways, the ways in, the panel and the stairs -----
    const pieces = [], keep = [];
    for (const d of doors) keep.push(d.axis === 'u' ? { u0: d.c - 0.65, u1: d.c + 0.65, v0: d.w0 - 1.0, v1: d.w1 + 1.0 } : { u0: d.w0 - 1.0, u1: d.w1 + 1.0, v0: d.c - 0.65, v1: d.c + 0.65 });
    for (const en of entries) {
      // (where you come in, and the way from the wall to it)
      const [u, v] = en.in;
      keep.push({ u0: u - 0.75, u1: u + 0.75, v0: v - 0.8, v1: v + 0.8 });
      if (en.kind === 'win') keep.push({ u0: Math.min(u, en.u) - 0.1, u1: Math.max(u, en.u) + 0.1, v0: v - 0.6, v1: v + 0.6 });
      else keep.push({ u0: u - 0.6, u1: u + 0.6, v0: en.kind === 'front' ? 0 : v - 0.1, v1: en.kind === 'front' ? v + 0.1 : D });
    }
    keep.push({ u0: pu - 0.6, u1: pu + 0.6, v0: 0, v1: e + 1.2 });
    if (stairs) { pieces.push(Object.assign({ kind: 'stairs', room: hall, h: ceil, face: 'v-', solid: true }, stairs)); keep.push({ u0: stairs.u0 - 0.2, u1: stairs.u1 + 0.2, v0: stairs.v0 - 1.1, v1: stairs.v0 }); }
    for (const w of wins) {
      const a = w.c - w.w / 2, b = w.c + w.w / 2;
      keep.push(Object.assign({ tallOnly: true }, w.side === 'front' ? { u0: a, u1: b, v0: 0, v1: e + 0.7 } : w.side === 'back' ? { u0: a, u1: b, v0: D - e - 0.7, v1: D } : w.side === 'left' ? { u0: 0, u1: e + 0.7, v0: a, v1: b } : { u0: W - e - 0.7, u1: W, v0: a, v1: b }));
    }
    const hit = (a, b) => a.u0 < b.u1 && a.u1 > b.u0 && a.v0 < b.v1 && a.v1 > b.v0;
    const freeR = (r, tall) => !keep.some(k => (tall || !k.tallOnly) && hit(r, k)) && !pieces.some(p => p.solid !== false && hit(r, p));
    const slot = (Rm, side, w, d, f) => {
      if (side < 2) {
        const Ln = Rm.u1 - Rm.u0; if (w + 0.1 > Ln) return null;
        const c = Rm.u0 + clamp(f * Ln, w / 2 + 0.05, Ln - w / 2 - 0.05), v0 = side === 0 ? Rm.v0 + 0.01 : Rm.v1 - d - 0.01;
        return { u0: c - w / 2, u1: c + w / 2, v0, v1: v0 + d, face: side === 0 ? 'v+' : 'v-' };
      }
      const Ln = Rm.v1 - Rm.v0; if (w + 0.1 > Ln) return null;
      const c = Rm.v0 + clamp(f * Ln, w / 2 + 0.05, Ln - w / 2 - 0.05), u0 = side === 2 ? Rm.u0 + 0.01 : Rm.u1 - d - 0.01;
      return { u0, u1: u0 + d, v0: c - w / 2, v1: c + w / 2, face: side === 2 ? 'u+' : 'u-' };
    };
    const put = (Rm, kind, w, d, hgt, sideList, fs = [0.5, 0.3, 0.7, 0.15, 0.85], o = {}) => {
      for (const side of sideList) for (const f of fs) {
        const r = slot(Rm, side, w, d, f); if (!r) continue;
        if (!freeR({ u0: r.u0 - 0.04, u1: r.u1 + 0.04, v0: r.v0 - 0.04, v1: r.v1 + 0.04 }, hgt > 1.0)) continue;
        const pc = Object.assign(r, { kind, room: Rm, h: hgt, side, f, w, d }, o); pieces.push(pc); return pc;
      }
      return null;
    };
    // (a piece out in the room: centred on (u, v), w along u, d along v)
    const putAt = (Rm, kind, u, v, w, d, hgt, o = {}) => {
      const r = { u0: u - w / 2, u1: u + w / 2, v0: v - d / 2, v1: v + d / 2 };
      if (r.u0 < Rm.u0 + 0.05 || r.u1 > Rm.u1 - 0.05 || r.v0 < Rm.v0 + 0.05 || r.v1 > Rm.v1 - 0.05 || (o.solid !== false && !freeR(r, hgt > 1))) return null;
      const pc = Object.assign(r, { kind, room: Rm, h: hgt, face: 'v+', w, d }, o); pieces.push(pc); return pc;
    };
    const sub = (p, a0, a1, b0, b1) => p.face === 'v+' ? [p.u0 + a0, p.u0 + a1, p.v0 + b0, p.v0 + b1] : p.face === 'v-' ? [p.u1 - a1, p.u1 - a0, p.v1 - b1, p.v1 - b0] : p.face === 'u+' ? [p.u0 + b0, p.u0 + b1, p.v1 - a1, p.v1 - a0] : [p.u1 - b1, p.u1 - b0, p.v0 + a0, p.v0 + a1];
    const out = p => p.face === 'v+' ? [0, 1] : p.face === 'v-' ? [0, -1] : p.face === 'u+' ? [1, 0] : [-1, 0];
    const outer = Rm => [Rm.u0 < e + 0.05 ? 2 : -1, Rm.u1 > W - e - 0.05 ? 3 : -1].filter(s => s >= 0);
    const loot = [], K2 = K.items, val = (k, m = 1) => Math.round(lerp(K2[k].v[0], K2[k].v[1], R()) * m / 10) * 10, rm = rich ? 2.2 : 1;
    const jewel = () => { const j = K.jewels[Math.floor(R() * K.jewels.length)]; return { name: j[0], v: Math.round(lerp(j[1], j[2], R()) * (rich ? 2.2 : 1) / 10) * 10 }; };
    const item = (kind, Rm, u, v, y, dir, o = {}) => { const it = Object.assign({ id: loot.length, kind, room: Rm, u, v, y, dir, name: K2[kind] ? K2[kind].name : kind, big: !!(K2[kind] && K2[kind].big), bulk: K2[kind] ? K2[kind].bulk : 0, v$: K2[kind] ? val(kind, rm) : 0 }, o); loot.push(it); return it; };
    const stash = (pc, name, cash, nj, o = {}) => { const [a, b] = [(pc.u0 + pc.u1) / 2, (pc.v0 + pc.v1) / 2], js = []; for (let i = 0; i < nj; i++) js.push(jewel()); return item('search', pc.room, a, b, pc.h, out(pc), Object.assign({ name, cash: Math.round(cash / 5) * 5, jewels: js, search: true }, o)); };
    // the living room: a sofa facing the TV, a coffee table and a rug between, an armchair, a lamp, a bookcase
    const lsides = [...outer(living), 0, 1, 2, 3];
    const sofa = put(living, 'sofa', rich ? 2.4 : 2.1, 0.92, 0.85, lsides);
    if (sofa) {
      const opp = sofa.side ^ 1;
      const tv = put(living, 'tvstand', 1.6, 0.45, 0.5, [opp], [sofa.f, 0.5, 0.35, 0.65]) || put(living, 'tvstand', 1.6, 0.45, 0.5, [0, 1, 2, 3].filter(s => s !== sofa.side));
      if (tv) {
        const [o0, o1] = out(tv), cu = (tv.u0 + tv.u1) / 2 - o0 * 0.05, cv = (tv.v0 + tv.v1) / 2 - o1 * 0.05;
        item('tv', living, cu, cv, 0.5, [o0, o1]);
        if (R() < 0.65) { const [a0, a1, b0b, b1b] = sub(tv, 1.18, 1.5, 0.08, 0.38); item('console', living, (a0 + a1) / 2, (b0b + b1b) / 2, 0.5, [o0, o1]); }
      }
      const ct = sub(sofa, sofa.w / 2 - 0.55, sofa.w / 2 + 0.55, sofa.d + 0.45, sofa.d + 1.05), rg = sub(sofa, sofa.w / 2 - 1.1, sofa.w / 2 + 1.1, sofa.d + 0.1, sofa.d + 1.5);
      pieces.push({ kind: 'rug', room: living, solid: false, h: 0.01, face: sofa.face, u0: Math.max(rg[0], living.u0 + 0.1), u1: Math.min(rg[1], living.u1 - 0.1), v0: Math.max(rg[2], living.v0 + 0.1), v1: Math.min(rg[3], living.v1 - 0.1) });
      const ctr = { u0: ct[0], u1: ct[1], v0: ct[2], v1: ct[3] };
      if (freeR(ctr, false)) pieces.push(Object.assign(ctr, { kind: 'coffee', room: living, h: 0.42, face: sofa.face }));
      put(living, 'lamp', 0.36, 0.36, 1.6, [sofa.side], [sofa.f - (sofa.w / 2 + 0.3) / Math.max(1, sofa.side < 2 ? living.u1 - living.u0 : living.v1 - living.v0), sofa.f + (sofa.w / 2 + 0.3) / Math.max(1, sofa.side < 2 ? living.u1 - living.u0 : living.v1 - living.v0), 0.05, 0.95]);
      // a painting over the sofa (always in the big houses)
      if (rich || R() < 0.45) { const [s0, s1] = out(sofa), [a0, a1, c0, c1] = sub(sofa, 0, sofa.w, 0, 0.02); item('painting', living, (a0 + a1) / 2 - s0 * 0.01, (c0 + c1) / 2 - s1 * 0.01, 1.62, [s0, s1], { wall: true, art: Math.floor(R() * 5) }); }
    }
    put(living, 'armchair', 0.9, 0.85, 0.9, [0, 1, 2, 3], [0.2, 0.8, 0.5]);
    const shelf = put(living, 'shelf', 1.0, 0.36, 1.9, [0, 1, 2, 3], [0.85, 0.15, 0.5]);
    if (shelf && R() < 0.35) { const [o0, o1] = out(shelf); item('camera', living, (shelf.u0 + shelf.u1) / 2 + o0 * 0.04, (shelf.v0 + shelf.v1) / 2 + o1 * 0.04, 1.14, [o0, o1]); }
    put(living, 'plant', 0.42, 0.42, 1.1, [0, 1, 2, 3], [0.02, 0.98]);
    // the kitchen: a counter (the stove in it, cupboards over it), the fridge, a table and chairs
    const ks = [...outer(kitchen), 1, 0];
    const kl = Math.min(4.2, (ks[0] < 2 ? kitchen.u1 - kitchen.u0 : kitchen.v1 - kitchen.v0) - 1.4);
    const counter = put(kitchen, 'counter', Math.max(1.6, kl), 0.62, 0.92, ks, [0.42, 0.5, 0.35, 0.6]);
    if (counter) {
      put(kitchen, 'fridge', 0.8, 0.72, 1.85, [counter.side], [counter.f + (counter.w / 2 + 0.5) / Math.max(1, counter.side < 2 ? kitchen.u1 - kitchen.u0 : kitchen.v1 - kitchen.v0), counter.f - (counter.w / 2 + 0.5) / Math.max(1, counter.side < 2 ? kitchen.u1 - kitchen.u0 : kitchen.v1 - kitchen.v0), 0.02, 0.98]) || put(kitchen, 'fridge', 0.8, 0.72, 1.85, [0, 1, 2, 3], [0.05, 0.95]);
      stash(counter, 'the kitchen drawers', lerp(20, 150, R()) * rm, 0, { verb: 'Check' });
      if (R() < 0.3) { const [a0, a1, c0, c1] = sub(counter, 0.4, 0.7, 0.12, 0.42); item('tablet', kitchen, (a0 + a1) / 2, (c0 + c1) / 2, 0.92, out(counter)); }
    }
    const kcu = (kitchen.u0 + kitchen.u1) / 2, kcv = (kitchen.v0 + kitchen.v1) / 2;
    let table = null;
    for (const [du2, dv2] of [[0, 0], [0.4, 0], [-0.4, 0], [0, 0.35], [0, -0.35], [0.5, 0.4], [-0.5, -0.4]]) { table = putAt(kitchen, 'table', kcu + du2, kcv + dv2, 1.2, 0.8, 0.75); if (table) break; }
    if (table) {
      const tu = (table.u0 + table.u1) / 2, tv = (table.v0 + table.v1) / 2;
      for (const [cu, cv, f] of [[tu - 0.3, table.v0 - 0.32, 'v+'], [tu + 0.3, table.v1 + 0.32, 'v-'], [table.u0 - 0.32, tv, 'u+'], [table.u1 + 0.32, tv, 'u-']]) putAt(kitchen, 'chair', cu, cv, 0.46, 0.46, 0.9, { face: f, low: true });
      if (R() < 0.45) item('laptop', kitchen, tu + 0.1, tv, 0.75, [0, 1]);
    }
    // the bedroom: the bed (headboard to a wall), a nightstand each side, a dresser, a wardrobe
    const bsides = [...outer(bedroom), 0, 1];
    const bed = put(bedroom, 'bed', rich ? 1.8 : 1.6, 2.05, 0.6, bsides, [0.5, 0.4, 0.6]);
    let sleepRoom = null, bedSide = null;
    if (bed) {
      const Ln = bed.side < 2 ? bedroom.u1 - bedroom.u0 : bedroom.v1 - bedroom.v0, df = (bed.w / 2 + 0.28) / Math.max(1, Ln);
      const n1 = put(bedroom, 'nightstand', 0.46, 0.4, 0.58, [bed.side], [bed.f - df]), n2 = put(bedroom, 'nightstand', 0.46, 0.4, 0.58, [bed.side], [bed.f + df]);
      if (n1 && R() < 0.55) stash(n1, 'the nightstand', lerp(0, 80, R()) * rm, 1);
      if (n2 && R() < 0.3) stash(n2, 'the other nightstand', lerp(0, 60, R()), R() < 0.5 ? 1 : 0);
      if (R() < 0.2) item('laptop', bedroom, (bed.u0 + bed.u1) / 2, (bed.v0 + bed.v1) / 2, 0.6, out(bed));
      if (C.home && !C.two) { sleepRoom = bedroom; bed.sleeper = true; }
      // (where whoever's asleep gets up: beside the bed, or at its foot)
      const inRoom = q => q[0] > bedroom.u0 + 0.35 && q[0] < bedroom.u1 - 0.35 && q[1] > bedroom.v0 + 0.35 && q[1] < bedroom.v1 - 0.35;
      for (const sd of [sub(bed, -0.62, -0.32, 1.1, 1.4), sub(bed, bed.w + 0.32, bed.w + 0.62, 1.1, 1.4), sub(bed, bed.w / 2 - 0.15, bed.w / 2 + 0.15, bed.d + 0.4, bed.d + 0.7)]) { const q = [(sd[0] + sd[1]) / 2, (sd[2] + sd[3]) / 2]; if (inRoom(q)) { bedSide = q; break; } }
    }
    const dresser = put(bedroom, 'dresser', 1.3, 0.5, 0.85, [0, 1, 2, 3].filter(s => !bed || s !== bed.side), [0.5, 0.3, 0.7]);
    if (dresser) {
      stash(dresser, 'the dresser', lerp(50, 400, R()) * (rich ? 3 : 1), rich ? 2 : 1);
      if (rich) stash(dresser, 'the jewellery box', 0, 2, { verb: 'Open', jbox: true, u: (dresser.u0 + dresser.u1) / 2 + out(dresser)[1] * 0.35, v: (dresser.v0 + dresser.v1) / 2 + out(dresser)[0] * 0.35, y: 0.85 });
      else if (R() < 0.3) { const [o0, o1] = out(dresser), [a0, a1, c0, c1] = sub(dresser, 0.85, 1.05, 0.15, 0.35); item('camera', bedroom, (a0 + a1) / 2, (c0 + c1) / 2, 0.85, [o0, o1]); }
    }
    put(bedroom, 'wardrobe', 1.2, 0.6, 2.0, [0, 1, 2, 3], [0.15, 0.85, 0.5]);
    // a study (the wider houses): a desk and a chair, a bookcase
    if (study) {
      const desk = put(study, 'desk', 1.3, 0.65, 0.75, [...outer(study), 1, 0, 2, 3]);
      if (desk) { const [o0, o1] = out(desk); putAt(study, 'chair', (desk.u0 + desk.u1) / 2 + o0 * 0.75, (desk.v0 + desk.v1) / 2 + o1 * 0.75, 0.46, 0.46, 0.9, { face: o1 > 0 ? 'v-' : o1 < 0 ? 'v+' : o0 > 0 ? 'u-' : 'u+', low: true }); if (R() < 0.7) item('laptop', study, (desk.u0 + desk.u1) / 2, (desk.v0 + desk.v1) / 2, 0.75, [o0, o1]); if (R() < 0.35) { const [a0, a1, c0, c1] = sub(desk, 0.1, 0.3, 0.2, 0.4); item('camera', study, (a0 + a1) / 2, (c0 + c1) / 2, 0.75, [o0, o1]); } }
      put(study, 'shelf', 1.0, 0.36, 1.9, [0, 1, 2, 3], [0.8, 0.2, 0.5]);
    }
    // a dining room: the table and its chairs, a sideboard (the good silver in it), a painting in the big houses
    if (dining) {
      const sb = put(dining, 'sideboard', 1.6, 0.45, 0.85, [...outer(dining), 0, 1]);
      if (sb) { stash(sb, 'the sideboard', lerp(0, 80, R()), 0, { silver: true }); if (rich && R() < 0.6) { const [s0, s1] = out(sb), [a0, a1, c0, c1] = sub(sb, 0, sb.w, 0, 0.02); item('painting', dining, (a0 + a1) / 2 - s0 * 0.01, (c0 + c1) / 2 - s1 * 0.01, 1.7, [s0, s1], { wall: true, art: Math.floor(R() * 5) }); } }
      const dcu = (dining.u0 + dining.u1) / 2, dcv = (dining.v0 + dining.v1) / 2;
      let dt = null;
      for (const [a, b] of [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) { dt = putAt(dining, 'table', dcu + a, dcv + b, 1.6, 0.9, 0.75, { dining: true }); if (dt) break; }
      if (dt) for (const [cu, cv, f] of [[dcu - 0.4, dt.v0 - 0.32, 'v+'], [dcu + 0.4, dt.v0 - 0.32, 'v+'], [dcu - 0.4, dt.v1 + 0.32, 'v-'], [dcu + 0.4, dt.v1 + 0.32, 'v-']]) putAt(dining, 'chair', cu, cv, 0.46, 0.46, 0.9, { face: f, low: true });
    }
    // the hall: a narrow table by the door with the key bowl, coats; a painting in the big houses
    const ht = put(hall, 'hallTable', 1.0, 0.36, 0.8, [2, 3, 1], [0.35, 0.65, 0.2, 0.8]);
    if (ht) { stash(ht, 'the key bowl', lerp(5, 40, R()), 0, { verb: 'Check' }); if (rich && R() < 0.6) { const [s0, s1] = out(ht), [a0, a1, c0, c1] = sub(ht, 0, ht.w, 0, 0.02); item('painting', hall, (a0 + a1) / 2 - s0 * 0.01, (c0 + c1) / 2 - s1 * 0.01, 1.62, [s0, s1], { wall: true, art: Math.floor(R() * 5) }); } }
    put(hall, 'coats', 0.5, 0.32, 1.8, [2, 3, 1], [0.15, 0.85]);
    for (const it of loot) if (it.wall) { const r = it.dir; it.at = [it.u + r[0] * 1.0, it.v + r[1] * 1.0]; }
    const palette = ['#e6e0d2', '#dde3df', '#ece2cf', '#e1dace', '#d6dbe2', '#e8dccb'];
    C.plan = { rooms, doors, walls, wins, entries, pieces, loot, panel, stairs, ceil, vs, hall, living, kitchen, bedroom, dining, study, garage, sleepRoom, bedSide, alarmU, du, bdu,
      wallCol: palette[Math.floor(R() * palette.length)], doorCol: ['#6a4a32', '#2f4a5a', '#7a2f2a', '#e8e4da', '#3a3c40'][Math.floor(R() * 5)], fab: ['#4a5a6a', '#7a5a48', '#5a6a52', '#8a8478', '#3a3c48', '#9a6a5a'][Math.floor(R() * 6)], woodC: ['#7a5636', '#5a3e28', '#9a7450', '#3e2c20'][Math.floor(R() * 4)] };
    return C.plan;
  },
  roomIn(rooms, u, v) {
    let best = null, bd = 1e9;
    for (const r of rooms) {
      if (r.kind === 'garage') continue;
      const du = Math.max(r.u0 - u, 0, u - r.u1), dv = Math.max(r.v0 - v, 0, v - r.v1), d = du + dv;
      if (d < bd) { bd = d; best = r; }
    }
    return best;
  },
  roomAt(C, u, v) { return this.roomIn(this.plan(C).rooms, u, v); },
  // ---------- per frame ----------
  update(dt) {
    if (!this.ready) return;
    this.t += dt;
    const night = this.isNight();
    if (night && this.nightId !== this.nightOf()) this.pickNight(this.nightOf());
    if (!night && this.cands.length && Time.hour > BURGLARY.dawn + 0.1 && Time.hour < BURGLARY.from - 0.5 && !this.inside) { this.releaseAll(); this.nightId = -99; }
    // (cuffed or out cold: what's in your hands and your pockets goes)
    if (Game.over && !this.wasOver) this.lost();
    this.wasOver = Game.over;
    if ((this.tickT = (this.tickT || 0) - dt) <= 0) { this.tickT = 0.5; this.tickCands(); }
    for (const C of this.cands) this.timers(C, dt);
    if (this.mini) this.miniTick(dt);
    this.carryTick(dt);
    const C = this.cur;
    if (C && this.inside) this.insideTick(C, dt);
    this.lighting(dt);
    if ((this.hudT -= dt) <= 0) { this.hudT = 0.12; this.hudTick(); }
  },
  // the cars in the drives (put there out of sight), the back doors and the alarm boxes on the houses near you
  tickCands() {
    const Pl = Player, px = Pl.vehicle ? Pl.vehicle.x : Pl.x, pz = Pl.vehicle ? Pl.vehicle.z : Pl.z;
    for (const C of this.cands) {
      const dd = d2(px, pz, C.cx, C.cz);
      if (dd < 170 * 170) { this.plan(C); if (!C.ext) this.exterior(C); }
      else if (dd > 260 * 260 && C.ext && C !== this.cur) this.dropExt(C);
      const s = C.drive; if (!s || dd > 165 * 165) continue;
      if (s.car === 'skip') s.car = null;
      const car = s.car && !s.car.removed ? s.car : null;
      const hidden = dd > 120 * 120 || (dd > 45 * 45 && !Traffic.visible(s.x, s.z, 0.4));
      if (C.home && !car && hidden && !Vehicles.list.some(o => !o.removed && d2(o.x, o.z, s.x, s.z) < 9)) {
        const ty = Traffic.pickType('N'), v = Vehicles.spawn(/taxi|cab|police/.test(ty) ? 'sedan' : ty, s.x, s.z, s.h, { parked: true });
        v.parkedSpot = s; s.car = v; v.alarm = Math.random() < 0.3;
      } else if (!C.home && car && hidden && car.parkedSpot === s && !car.isPlayer && !car.driver && car !== Pl.vehicle && !(car.burg && car.burg.length)) { car.remove(); s.car = null; }
    }
  },
  // the clocks that run whether you're inside or not: the alarm, a call to the police, the neighbours, the noise
  timers(C, dt) {
    const st = C.st;
    if (st.noise > 0 && !(this.inside && this.cur === C)) st.noise = Math.max(0, st.noise - BURGLARY.noise.decay * dt);
    st.lightK = damp(st.lightK, st.lights, 3, dt);
    if (st.alarm === 'count') {
      st.alarmT -= dt;
      if ((st.beep -= dt) <= 0) { st.beep = st.alarmT < 6 ? 0.5 : 1; if (this.cur === C && this.inside) Audio.beep && Audio.beep(false); }
      if (st.alarmT <= 0) { if (this.mini && this.mini.kind === 'pad') this.closeMini(); this.ring(C); }
    } else if (st.alarm === 'ring') {
      st.ringT -= dt;
      if ((st.ringBeep -= dt) <= 0) { st.ringBeep = 4; if (d2(Player.x, Player.z, C.cx, C.cz) < 160 * 160) Audio.alarm && Audio.alarm(C.cx, C.cz); }
      if (st.ringT <= 0) st.alarm = 'rang';
    }
    if (st.callT > 0 && !st.reported) {
      const p = C.res && C.res.p, out = p && !p.removed && (p.dead || p.rag || p.state === 'fly' || p.state === 'down' || p.state === 'getup');
      if (p && p.dead && !p.removed) st.callT = 0;
      else if (out) st.callT = Math.max(st.callT, 0.5);
      else if ((st.callT -= dt) <= 0) this.report(C, 'them');
    }
    if (st.neigh > 0 && !st.reported) {
      const near = (this.inside && this.cur === C) || d2(Player.x, Player.z, C.cx, C.cz) < 45 * 45;
      if (near && (st.neigh -= dt) <= 0) this.report(C, 'neighbour');
    }
    if (C.ext && C.ext.lit) C.ext.lit.visible = st.lightK > 0.3;
    // (the box on the wall: a slow blink, flashing when it's going off)
    if (C.ext && C.ext.led) { const ring = st.alarm === 'ring', k = ring ? (Math.sin(this.t * 14) > 0 ? 2.4 : 0.15) : st.alarm === 'off' || st.alarm === 'none' ? 0.05 : (this.t % 2) < 0.15 ? 1.6 : 0.2; C.ext.led.material.color.setRGB(k, k * 0.08, k * 0.05); }
  },
  // ---------- outside: the back door and the alarm box on the house ----------
  exterior(C) {
    const Pn = this.plan(C), B = new PBRBuilder(), G = new PBRBuilder(), D = C.D;
    const bx = (Bq, u0, u1, v0, v1, y0, y1, col, rm) => { const A = this.A(C, u0, u1, v0, v1); Bq.box(A.x0, A.x1, C.y + y0, C.y + y1, A.z0, A.z1, col, rm); };
    const bk = Pn.entries.find(en => en.kind === 'back');
    if (bk) {
      const u = bk.u;
      bx(B, u - 0.55, u + 0.55, D - 0.01, D + 0.05, 0, 2.16, _c('#ece8de'), RM.paint);
      bx(B, u - 0.47, u + 0.47, D, D + 0.08, 0.04, 2.08, _c(Pn.doorCol), RM.paint);
      bx(B, u + 0.3, u + 0.36, D + 0.08, D + 0.12, 0.98, 1.04, _c('#c8b070'), RM.metal);
      bx(B, u - 0.7, u + 0.7, D, D + 0.45, 0, 0.14, _c('#bdb8ad'), RM.conc);
      bx(G, u - 0.09, u + 0.09, D, D + 0.12, 2.26, 2.42, _c('#2a2620'), RM.metal);
    }
    if (C.alarm) {
      const u = Pn.alarmU, ya = Math.min(2.5, C.h.wallH - 0.55);
      bx(B, u - 0.18, u + 0.18, -0.11, 0, ya - 0.24, ya + 0.24, _c('#f2f0ea'), RM.plastic);
      bx(B, u - 0.15, u + 0.15, -0.115, -0.105, ya - 0.08, ya - 0.02, _c('#c8261e'), RM.plastic);
    }
    // the blinds down in every window (it's dark in there); one lit from inside once someone's up
    const Lw = new PBRBuilder(), fw = this.facadeWins(C), D0 = C.D, W0 = C.W;
    // (the facade measures its windows' heights from the world's zero, not from the curb the wall stands on)
    const pane = (Bq, w, o0, o1, a, b, y0, y1, col, rm) => { const dy = -C.y; a -= 0.02; b += 0.02; y0 += dy - 0.02; y1 += dy + 0.02; if (w.side === 'front') bx(Bq, a, b, -o1, -o0, y0, y1, col, rm); else if (w.side === 'back') bx(Bq, a, b, D0 + o0, D0 + o1, y0, y1, col, rm); else if (w.side === 'left') bx(Bq, -o1, -o0, a, b, y0, y1, col, rm); else bx(Bq, W0 + o0, W0 + o1, a, b, y0, y1, col, rm); };
    const blind = _c('#2a2c30'), slat = _c('#3a3c40');
    for (const w of fw) {
      pane(G, w, 0.008, 0.014, w.a, w.b, w.y0, w.y1, blind, [0.7, 0]);
      for (let y = w.y0 + 0.12; y < w.y1 - 0.05; y += 0.16) pane(G, w, 0.014, 0.017, w.a + 0.03, w.b - 0.03, y, y + 0.025, slat, [0.6, 0]);
    }
    const litW = fw.filter(w => w.side === 'front' && w.fi === (C.two ? 1 : 0)).sort((p, q) => Math.abs((p.a + p.b) / 2 - W0 / 2) - Math.abs((q.a + q.b) / 2 - W0 / 2))[0];
    if (litW) pane(Lw, litW, 0.017, 0.02, litW.a, litW.b, litW.y0, litW.y1, _c('#ffd9a0'), RM.paint);
    const ext = C.ext = { meshes: [] };
    const add = (Bq, m) => { const g = Bq.build(); if (!g.attributes.position.count) return null; const me = new THREE.Mesh(g, m); scene.add(me); ext.meshes.push(me); return me; };
    add(B, this.matsGet().room);
    add(G, this.mats.plainOut);
    ext.lit = add(Lw, this.mats.lamp); if (ext.lit) ext.lit.visible = false;
    if (C.alarm) {
      const u = Pn.alarmU, ya = Math.min(2.5, C.h.wallH - 0.55), Bl = new PBRBuilder();
      bx(Bl, u - 0.03, u + 0.03, -0.125, -0.11, ya + 0.12, ya + 0.17, _c('#ffffff'), RM.paint);
      const g = Bl.build(), me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x400000 }));
      scene.add(me); ext.meshes.push(me); ext.led = me;
    }
  },
  dropExt(C) {
    if (!C.ext) return;
    for (const m of C.ext.meshes) { scene.remove(m); m.geometry.dispose(); if (m === C.ext.led) m.material.dispose(); }
    C.ext = null;
  },
  // ---------- the look ----------
  matsGet() {
    if (this.mats) return this.mats;
    const U = this.U = { uFill: { value: new THREE.Color(0.02, 0.024, 0.036) } };
    const mk = (key, map) => {
      const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, map: map || null });
      m.userData.noWet = true;
      m.onBeforeCompile = sh => {
        Atmos.inject(sh, m);
        sh.uniforms.uBurgFill = U.uFill;
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aRM; varying vec2 vRM;').replace('#include <fog_vertex>', '#include <fog_vertex>\nvRM = aRM;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRM; uniform vec3 uBurgFill;')
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vRM.x;')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vRM.y;')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uBurgFill;');
      };
      m.customProgramCacheKey = () => 'burg-' + key;
      return m;
    };
    const IM = typeof Interiors !== 'undefined' && Interiors.mats ? Interiors.mats : {};
    const win = canvasTex(128, 128, g => {
      // the moonlight a window throws on the floor: four panes, the bars between them, soft edges, fading off
      const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(6, 0, 116, 128);
      g.fillStyle = '#000'; g.fillRect(60, 0, 8, 128); g.fillRect(0, 56, 128, 7);
      g.globalCompositeOperation = 'destination-out';
      const sg = g.createLinearGradient(0, 0, 128, 0); sg.addColorStop(0, 'rgba(0,0,0,1)'); sg.addColorStop(0.1, 'rgba(0,0,0,0)'); sg.addColorStop(0.9, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,1)');
      g.fillStyle = sg; g.fillRect(0, 0, 128, 128);
    }, false, false);
    const rad = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }, false, false);
    const beam = canvasTex(32, 128, g => { const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(110,110,110,1)'); gr.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 128); }, false, false);
    this.mats = {
      room: mk('room'),
      wood: mk('wood', IM.wood && IM.wood.map), carpet: mk('carpet', IM.plain && IM.plain.map), tile: mk('tile', IM.terra && IM.terra.map),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      lamp: new THREE.MeshBasicMaterial({ vertexColors: true }),
      plainOut: pbrMaterial({ key: 'burgOut' }),
      moon: new THREE.MeshBasicMaterial({ map: win, color: 0x6f86b8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      spot: new THREE.MeshBasicMaterial({ map: rad, color: 0xfff1d0, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
      beam: new THREE.MeshBasicMaterial({ map: beam, color: 0xfff0d0, transparent: true, opacity: 0.085, blending: THREE.AdditiveBlending, depthWrite: false }),
      torch: new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.4, metalness: 0.6 }),
      lens: new THREE.MeshBasicMaterial({ color: 0xfff6e0 }),
    };
    return this.mats;
  },
  // ---------- inside: built when you go in, taken down when you leave ----------
  build(C) {
    const Pn = this.plan(C), M = this.matsGet(), R = mulberry32(C.seed + 9), Y = C.y, ceil = Pn.ceil, e = BURGLARY.e, W = C.W, D = C.D;
    const Bw = new PBRBuilder(), Bwood = new PBRBuilder(), Bcar = new PBRBuilder(), Btile = new PBRBuilder(), Bg = new PBRBuilder(), Bm = new PBRBuilder(), Bl = new PBRBuilder();
    const box = (B, r, y0, y1, col, rm) => { const A = this.A(C, r[0], r[1], r[2], r[3]); B.box(A.x0, A.x1, Y + y0, Y + y1, A.z0, A.z1, col, rm); };
    const sub = (p, a0, a1, b0, b1) => p.face === 'v+' ? [p.u0 + a0, p.u0 + a1, p.v0 + b0, p.v0 + b1] : p.face === 'v-' ? [p.u1 - a1, p.u1 - a0, p.v1 - b1, p.v1 - b0] : p.face === 'u+' ? [p.u0 + b0, p.u0 + b1, p.v1 - a1, p.v1 - a0] : [p.u1 - b1, p.u1 - b0, p.v0 + a0, p.v0 + a1];
    const full = p => [p.u0, p.u1, p.v0, p.v1];
    // (a flat quad facing up; with uvs, wound so it faces up whichever way the house's frame turns)
    const quadUp = (B, r, y, col, rm, uv) => {
      const a = this.W(C, r[0], r[2]), b = this.W(C, r[1], r[2]), c = this.W(C, r[1], r[3]), d = this.W(C, r[0], r[3]);
      const A3 = [a[0], Y + y, a[1]], B3 = [b[0], Y + y, b[1]], C3 = [c[0], Y + y, c[1]], D3 = [d[0], Y + y, d[1]];
      if (!uv) { B.quadOut(A3, B3, C3, D3, col, rm, [0, 1, 0]); return; }
      const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
      if (ny >= 0) B.quad(A3, B3, C3, D3, col, rm, uv[0], uv[1], uv[2], uv[3]); else B.quad(D3, C3, B3, A3, col, rm, uv[3], uv[2], uv[1], uv[0]);
    };
    const quadDown = (B, r, y, col, rm) => { const a = this.W(C, r[0], r[2]), b = this.W(C, r[1], r[2]), c = this.W(C, r[1], r[3]), d = this.W(C, r[0], r[3]); B.quadOut([a[0], Y + y, a[1]], [b[0], Y + y, b[1]], [c[0], Y + y, c[1]], [d[0], Y + y, d[1]], col, rm, [0, -1, 0]); };
    const wallC = _c(Pn.wallCol), trim = _c('#f2efe8'), ceilC = _c('#efede6'), fab = _c(Pn.fab), fab2 = fab.clone().multiplyScalar(0.85), woodC = _c(Pn.woodC), dark = _c('#26272a'), steel = _c('#c8ccd0'), white = _c('#ecebe6');
    const t = BURGLARY.t;
    // the floors (wood, carpet in the bedroom, tile in the kitchen), the ceiling (open over the stairs)
    for (const r of Pn.rooms) {
      const B = r.kind === 'bedroom' ? Bcar : r.kind === 'kitchen' ? Btile : Bwood, col = r.kind === 'bedroom' ? _c('#8a7a6a') : r.kind === 'kitchen' ? _c('#d8d2c6') : _c('#ffffff');
      quadUp(B, [r.u0 - t / 2, r.u1 + t / 2, r.v0 - t / 2, r.v1 + t / 2], 0.012, col, r.kind === 'kitchen' ? RM.tile : r.kind === 'bedroom' ? RM.fabric : [0.55, 0]);
    }
    const S0 = Pn.stairs;
    if (S0) {
      for (const r of [[e, W - e, e, S0.v0], [e, W - e, S0.v1, D - e], [e, S0.u0, S0.v0, S0.v1], [S0.u1, W - e, S0.v0, S0.v1]]) if (r[1] > r[0] && r[3] > r[2]) quadDown(Bw, r, ceil, ceilC, RM.paint);
      // (the dark of the landing up the stairs)
      quadDown(Bw, [S0.u0, S0.u1, S0.v0, S0.v1], ceil + 1.4, _c('#141416'), RM.paint);
      box(Bw, [S0.u0 - 0.05, S0.u0, S0.v0, S0.v1], ceil, ceil + 1.4, _c('#202024'), RM.paint); box(Bw, [S0.u1, S0.u1 + 0.05, S0.v0, S0.v1], ceil, ceil + 1.4, _c('#202024'), RM.paint);
      box(Bw, [S0.u0, S0.u1, S0.v0 - 0.05, S0.v0], ceil, ceil + 1.4, _c('#202024'), RM.paint);
    } else quadDown(Bw, [e, W - e, e, D - e], ceil, ceilC, RM.paint);
    // the walls, a skirting board round each room
    for (const w of Pn.walls) box(Bw, [w.u0, w.u1, w.v0, w.v1], w.y0 || 0, ceil, wallC, RM.paint);
    for (const r of Pn.rooms) {
      if (r.kind === 'garage') continue;
      box(Bw, [r.u0, r.u1, r.v0, r.v0 + 0.015], 0, 0.1, trim, RM.paint); box(Bw, [r.u0, r.u1, r.v1 - 0.015, r.v1], 0, 0.1, trim, RM.paint);
      box(Bw, [r.u0, r.u0 + 0.015, r.v0, r.v1], 0, 0.1, trim, RM.paint); box(Bw, [r.u1 - 0.015, r.u1, r.v0, r.v1], 0, 0.1, trim, RM.paint);
    }
    // the door frames
    for (const d of Pn.doors) {
      const a = d.c - d.w / 2, b = d.c + d.w / 2;
      if (d.axis === 'u') { box(Bw, [a - 0.06, a, d.w0 - 0.02, d.w1 + 0.02], 0, 2.12, trim, RM.paint); box(Bw, [b, b + 0.06, d.w0 - 0.02, d.w1 + 0.02], 0, 2.12, trim, RM.paint); box(Bw, [a - 0.06, b + 0.06, d.w0 - 0.02, d.w1 + 0.02], 2.06, 2.14, trim, RM.paint); }
      else { box(Bw, [d.w0 - 0.02, d.w1 + 0.02, a - 0.06, a], 0, 2.12, trim, RM.paint); box(Bw, [d.w0 - 0.02, d.w1 + 0.02, b, b + 0.06], 0, 2.12, trim, RM.paint); box(Bw, [d.w0 - 0.02, d.w1 + 0.02, a - 0.06, b + 0.06], 2.06, 2.14, trim, RM.paint); }
    }
    // the doors out (the front door, the back door) on the inside
    const doorC = _c(Pn.doorCol);
    box(Bw, [Pn.du - 0.5, Pn.du + 0.5, e, e + 0.05], 0, 2.12, trim, RM.paint); box(Bw, [Pn.du - 0.44, Pn.du + 0.44, e + 0.03, e + 0.07], 0.02, 2.06, doorC, RM.paint);
    box(Bw, [Pn.du + 0.28, Pn.du + 0.34, e + 0.07, e + 0.12], 0.98, 1.04, _c('#c8b070'), RM.metal);
    const bk = Pn.entries.find(en => en.kind === 'back');
    if (bk) { box(Bw, [bk.u - 0.5, bk.u + 0.5, D - e - 0.05, D - e], 0, 2.12, trim, RM.paint); box(Bw, [bk.u - 0.44, bk.u + 0.44, D - e - 0.07, D - e - 0.03], 0.02, 2.06, doorC, RM.paint); box(Bw, [bk.u - 0.34, bk.u - 0.28, D - e - 0.12, D - e - 0.07], 0.98, 1.04, _c('#c8b070'), RM.metal); }
    // the windows: the moonlit glass, the bars, a sill, the curtains; the light they throw on the floor
    const curt = _c(['#c8b8a0', '#8a9aaa', '#b8a890', '#a8b0a0', '#d0c8b8'][Math.floor(R() * 5)]);
    for (const w of Pn.wins) {
      const a = w.c - w.w / 2, b = w.c + w.w / 2, ym = (w.y0 + w.y1) / 2;
      // (in the wall's own frame: along it a..b, out from it 0..o)
      const R4 = (s, o0, o1, a0 = a, a1 = b) => s === 'front' ? [a0, a1, e + o0, e + o1] : s === 'back' ? [a0, a1, D - e - o1, D - e - o0] : s === 'left' ? [e + o0, e + o1, a0, a1] : [W - e - o1, W - e - o0, a0, a1];
      box(Bg, R4(w.side, -0.005, 0.004), w.y0, w.y1, _c('#3a4a68'), RM.glass);
      box(Bw, R4(w.side, 0, 0.05, a - 0.06, a), w.y0 - 0.04, w.y1 + 0.04, trim, RM.paint); box(Bw, R4(w.side, 0, 0.05, b, b + 0.06), w.y0 - 0.04, w.y1 + 0.04, trim, RM.paint);
      box(Bw, R4(w.side, 0, 0.05), w.y1, w.y1 + 0.06, trim, RM.paint); box(Bw, R4(w.side, 0, 0.14, a - 0.08, b + 0.08), w.y0 - 0.05, w.y0, trim, RM.paint);
      box(Bw, R4(w.side, 0, 0.035, w.c - 0.025, w.c + 0.025), w.y0, w.y1, trim, RM.paint); box(Bw, R4(w.side, 0, 0.035), ym - 0.02, ym + 0.02, trim, RM.paint);
      if (!w.entry) { box(Bw, R4(w.side, 0.06, 0.13, a - 0.32, a + 0.06), 0.25, Math.min(ceil - 0.08, w.y1 + 0.3), curt, RM.fabric); box(Bw, R4(w.side, 0.06, 0.13, b - 0.06, b + 0.32), 0.25, Math.min(ceil - 0.08, w.y1 + 0.3), curt, RM.fabric); }
      const fl = R4(w.side, 0.22, 1.9);
      const uv = w.side === 'front' ? [[0, 0], [1, 0], [1, 1], [0, 1]] : w.side === 'back' ? [[0, 1], [1, 1], [1, 0], [0, 0]] : w.side === 'left' ? [[0, 0], [0, 1], [1, 1], [1, 0]] : [[0, 1], [0, 0], [1, 0], [1, 1]];
      quadUp(Bm, fl, 0.02, white, RM.paint, uv);
    }
    // the alarm panel
    if (C.alarm) { const u = Pn.panel.u; box(Bw, [u - 0.13, u + 0.13, e, e + 0.04], 1.3, 1.62, _c('#f4f2ec'), RM.plastic); box(Bw, [u - 0.1, u + 0.1, e + 0.04, e + 0.045], 1.48, 1.58, _c('#1a2a22'), RM.glass); }
    // ----- the furniture -----
    const lampGlow = [];
    for (const p of Pn.pieces) {
      const w = p.w || (p.face === 'v+' || p.face === 'v-' ? p.u1 - p.u0 : p.v1 - p.v0), d = p.d || (p.face === 'v+' || p.face === 'v-' ? p.v1 - p.v0 : p.u1 - p.u0);
      switch (p.kind) {
        case 'sofa':
          box(Bw, full(p), 0, 0.1, dark, RM.wood);
          box(Bw, sub(p, 0.05, w - 0.05, 0.2, d - 0.02), 0.1, 0.45, fab, RM.fabric);
          box(Bw, sub(p, 0, w, 0, 0.24), 0.1, 0.86, fab2, RM.fabric);
          box(Bw, sub(p, 0, 0.2, 0, d), 0.1, 0.64, fab2, RM.fabric); box(Bw, sub(p, w - 0.2, w, 0, d), 0.1, 0.64, fab2, RM.fabric);
          for (let k = 0; k < 2; k++) box(Bw, sub(p, 0.22 + k * (w - 0.44) / 2 + 0.02, 0.22 + (k + 1) * (w - 0.44) / 2 - 0.02, 0.26, d - 0.06), 0.45, 0.53, fab.clone().multiplyScalar(1.05), RM.fabric);
          box(Bw, sub(p, 0.3, 0.7, 0.24, 0.4), 0.45, 0.78, _c(['#c8a050', '#a8483a', '#e8e0d0'][Math.floor(R() * 3)]), RM.fabric);
          break;
        case 'armchair':
          box(Bw, full(p), 0, 0.1, dark, RM.wood); box(Bw, sub(p, 0.15, w - 0.15, 0.2, d), 0.1, 0.46, fab2, RM.fabric);
          box(Bw, sub(p, 0, w, 0, 0.22), 0.1, 0.9, fab2, RM.fabric); box(Bw, sub(p, 0, 0.15, 0, d), 0.1, 0.62, fab2, RM.fabric); box(Bw, sub(p, w - 0.15, w, 0, d), 0.1, 0.62, fab2, RM.fabric);
          break;
        case 'tvstand':
          box(Bwood, full(p), 0.06, 0.5, woodC, RM.wood); box(Bw, sub(p, 0.05, w - 0.05, d - 0.01, d + 0.002), 0.12, 0.28, woodC.clone().multiplyScalar(0.7), RM.wood);
          break;
        case 'coffee':
          box(Bwood, full(p), 0.36, 0.42, woodC, RM.wood);
          for (const [a0, b0] of [[0.04, 0.04], [w - 0.09, 0.04], [0.04, d - 0.09], [w - 0.09, d - 0.09]]) box(Bwood, sub(p, a0, a0 + 0.05, b0, b0 + 0.05), 0, 0.36, woodC, RM.wood);
          box(Bw, sub(p, w * 0.3, w * 0.3 + 0.22, d * 0.3, d * 0.3 + 0.16), 0.42, 0.45, _c('#8a3a2a'), RM.paint);
          break;
        case 'rug': quadUp(Bcar, full(p), 0.016, _c(['#8a4a3a', '#3a4a6a', '#6a6a5a', '#9a8a6a'][Math.floor(R() * 4)]), RM.fabric); break;
        case 'lamp':
          box(Bw, sub(p, 0.08, w - 0.08, 0.08, d - 0.08), 0, 0.04, dark, RM.metal); box(Bw, sub(p, w / 2 - 0.02, w / 2 + 0.02, d / 2 - 0.02, d / 2 + 0.02), 0.04, 1.3, dark, RM.metal);
          box(Bw, full(p), 1.28, 1.58, _c('#e8dcc0'), RM.fabric); box(Bl, sub(p, -0.005, w + 0.005, -0.005, d + 0.005), 1.3, 1.56, _c('#fff0c8'), RM.paint);
          lampGlow.push(p);
          break;
        case 'shelf': {
          box(Bwood, full(p), 0, 1.9, woodC, RM.wood);
          for (let k = 0; k < 4; k++) { const y = 0.12 + k * 0.46; box(Bw, sub(p, 0.04, w - 0.04, 0.03, d - 0.02), y, y + 0.3, _c('#141414'), RM.paint); for (let j = 0; j < 7; j++) if (R() < 0.8) box(Bw, sub(p, 0.06 + j * 0.125, 0.06 + j * 0.125 + 0.1, d - 0.12, d - 0.02), y, y + 0.22 + R() * 0.06, _c(['#8a2a2a', '#2a4a7a', '#d8c8a0', '#2a5a3a', '#e8e0d0', '#5a3a6a'][Math.floor(R() * 6)]), RM.paint); }
          break;
        }
        case 'plant':
          box(Bw, sub(p, 0.06, w - 0.06, 0.06, d - 0.06), 0, 0.36, _c('#b86a4a'), RM.conc);
          box(Bw, full(p), 0.36, 1.1, _c('#2e4a2a'), RM.fabric);
          break;
        case 'counter': {
          box(Bw, sub(p, 0, w, 0.05, d), 0, 0.1, dark, RM.paint); box(Bw, sub(p, 0, w, 0, d - 0.05), 0.1, 0.88, _c(['#e8e4da', '#5a6a72', '#7a5a3e'][Math.floor(R() * 3)]), RM.paint);
          box(Bw, sub(p, 0, w, 0, d + 0.02), 0.88, 0.92, _c(['#d8d4cc', '#2a2a2c', '#b8b0a4'][Math.floor(R() * 3)]), [0.3, 0]);
          for (let x = 0.3; x < w - 0.1; x += 0.6) box(Bw, sub(p, x - 0.12, x + 0.12, d - 0.05, d - 0.02), 0.74, 0.76, steel, RM.metal);
          const sx = Math.min(w - 0.4, 1.0);
          box(Bw, sub(p, sx - 0.32, sx + 0.32, 0.06, d - 0.06), 0.92, 0.935, _c('#1a1a1c'), [0.2, 0.3]);
          box(Bg, sub(p, sx - 0.05, sx + 0.05, d - 0.04, d - 0.015), 0.8, 0.82, _c('#3aff6a').multiplyScalar(0.35), RM.paint);
          // the cupboards over it
          box(Bw, sub(p, 0, w, 0, 0.34), 1.45, Math.min(2.2, ceil - 0.1), _c('#e8e4da'), RM.paint); for (let x = 0.3; x < w - 0.1; x += 0.6) box(Bw, sub(p, x - 0.12, x + 0.12, 0.34, 0.36), 1.5, 1.52, steel, RM.metal);
          break;
        }
        case 'fridge': box(Bw, full(p), 0, 1.85, _c('#dfe2e4'), [0.3, 0.4]); box(Bw, sub(p, w - 0.12, w - 0.08, d, d + 0.04), 0.9, 1.5, steel, RM.metal); box(Bw, sub(p, 0, w, d - 0.005, d + 0.003), 1.18, 1.2, _c('#9a9ea2'), RM.metal); break;
        case 'table': {
          box(Bwood, full(p), 0.71, 0.75, woodC, RM.wood);
          const pw = p.u1 - p.u0, pd = p.v1 - p.v0;
          for (const [a0, b0] of [[0.05, 0.05], [pw - 0.1, 0.05], [0.05, pd - 0.1], [pw - 0.1, pd - 0.1]]) box(Bwood, [p.u0 + a0, p.u0 + a0 + 0.05, p.v0 + b0, p.v0 + b0 + 0.05], 0, 0.71, woodC, RM.wood);
          if (p.dining) box(Bw, [p.u0 + pw / 2 - 0.12, p.u0 + pw / 2 + 0.12, p.v0 + pd / 2 - 0.12, p.v0 + pd / 2 + 0.12], 0.75, 0.88, _c('#d8d0c0'), RM.paint);
          break;
        }
        case 'chair': box(Bwood, full(p), 0.42, 0.47, woodC, RM.wood); box(Bwood, sub(p, 0, p.u1 - p.u0, 0, 0.05), 0.47, 0.92, woodC, RM.wood); for (const [a0, b0] of [[0.03, 0.03], [0.39, 0.03], [0.03, 0.39], [0.39, 0.39]]) box(Bwood, [p.u0 + a0, p.u0 + a0 + 0.04, p.v0 + b0, p.v0 + b0 + 0.04], 0, 0.42, woodC, RM.wood); break;
        case 'bed': {
          box(Bwood, full(p), 0, 0.3, woodC, RM.wood); box(Bwood, sub(p, -0.04, w + 0.04, 0, 0.08), 0, 1.1, woodC, RM.wood);
          box(Bw, sub(p, 0.04, w - 0.04, 0.08, d - 0.04), 0.3, 0.56, white, RM.fabric);
          const bl = _c(['#5a6a8a', '#8a5a5a', '#d8d0c0', '#4a6a5a', '#7a6a8a'][Math.floor(R() * 5)]);
          box(Bw, sub(p, 0.02, w - 0.02, 0.7, d - 0.01), 0.42, 0.6, bl, RM.fabric);
          for (let k = 0; k < 2; k++) box(Bw, sub(p, 0.12 + k * (w / 2 - 0.06), w / 2 - 0.06 + k * (w / 2 - 0.06), 0.12, 0.5), 0.56, 0.7, white, RM.fabric);
          if (p.sleeper) { box(Bw, sub(p, w * 0.25, w * 0.25 + 0.5, 0.5, 1.75), 0.6, 0.78, bl.clone().multiplyScalar(0.95), RM.fabric); box(Bw, sub(p, w * 0.25 + 0.12, w * 0.25 + 0.36, 0.16, 0.42), 0.68, 0.84, _c('#4a3a2e'), RM.fabric); }
          break;
        }
        case 'nightstand': box(Bwood, full(p), 0, 0.58, woodC, RM.wood); box(Bw, sub(p, 0.05, w - 0.05, d - 0.01, d + 0.005), 0.4, 0.44, _c('#c8b070'), RM.metal); box(Bw, sub(p, 0.15, 0.31, 0.12, 0.28), 0.58, 0.62, dark, RM.metal); box(Bw, sub(p, 0.12, 0.34, 0.09, 0.31), 0.84, 1.02, _c('#e8dcc0'), RM.fabric); box(Bw, sub(p, 0.215, 0.235, 0.19, 0.21), 0.62, 0.84, dark, RM.metal); box(Bl, sub(p, 0.115, 0.345, 0.085, 0.315), 0.85, 1.01, _c('#fff0c8'), RM.paint); lampGlow.push(p); break;
        case 'dresser': box(Bwood, full(p), 0, 0.85, woodC, RM.wood); for (let k = 0; k < 3; k++) { box(Bw, sub(p, 0.04, w - 0.04, d - 0.005, d + 0.004), 0.12 + k * 0.24, 0.14 + k * 0.24, woodC.clone().multiplyScalar(0.6), RM.wood); box(Bw, sub(p, w / 2 - 0.1, w / 2 + 0.1, d, d + 0.03), 0.24 + k * 0.24, 0.26 + k * 0.24, _c('#c8b070'), RM.metal); } box(Bw, sub(p, 0.2, 0.5, 0.05, 0.08), 0.85, 1.3, _c('#9aa8b0'), [0.05, 0.9]); break;
        case 'wardrobe': box(Bwood, full(p), 0, 2.0, woodC, RM.wood); box(Bw, sub(p, w / 2 - 0.005, w / 2 + 0.005, d - 0.005, d + 0.004), 0.05, 1.95, woodC.clone().multiplyScalar(0.55), RM.wood); for (const s of [-1, 1]) box(Bw, sub(p, w / 2 + s * 0.08 - 0.015, w / 2 + s * 0.08 + 0.015, d, d + 0.03), 0.9, 1.2, _c('#c8b070'), RM.metal); break;
        case 'desk': box(Bwood, full(p), 0.71, 0.75, woodC, RM.wood); box(Bwood, sub(p, 0, 0.45, 0, d), 0, 0.71, woodC, RM.wood); box(Bwood, sub(p, w - 0.05, w, 0, d), 0, 0.71, woodC, RM.wood); box(Bw, sub(p, w - 0.5, w - 0.2, 0.05, 0.2), 0.75, 1.1, dark, RM.metal); break;
        case 'sideboard': box(Bwood, full(p), 0.08, 0.85, woodC, RM.wood); box(Bw, full(p), 0, 0.08, dark, RM.wood); for (let k = 0; k < 3; k++) box(Bw, sub(p, 0.08 + k * (w - 0.16) / 3 + 0.03, 0.08 + (k + 1) * (w - 0.16) / 3 - 0.03, d - 0.005, d + 0.004), 0.14, 0.78, woodC.clone().multiplyScalar(0.75), RM.wood); break;
        case 'hallTable': box(Bwood, sub(p, 0, w, 0, d), 0.76, 0.8, woodC, RM.wood); for (const a0 of [0.03, w - 0.07]) for (const b0 of [0.03, d - 0.07]) box(Bwood, sub(p, a0, a0 + 0.04, b0, b0 + 0.04), 0, 0.76, woodC, RM.wood); box(Bw, sub(p, w / 2 - 0.12, w / 2 + 0.12, d / 2 - 0.1, d / 2 + 0.1), 0.8, 0.86, _c('#b8a890'), RM.paint); box(Bw, sub(p, 0.2, w - 0.2, 0.01, 0.03), 1.15, 1.85, _c('#9aa8b0'), [0.05, 0.9]); break;
        case 'coats': box(Bw, sub(p, w / 2 - 0.025, w / 2 + 0.025, d / 2 - 0.025, d / 2 + 0.025), 0, 1.8, dark, RM.metal); box(Bw, sub(p, 0.05, w - 0.05, 0.05, d - 0.05), 1.0, 1.7, _c(['#3a3c48', '#6a4a32', '#2a3a2a'][Math.floor(R() * 3)]), RM.fabric); break;
        case 'stairs': {
          const n = p.n || 13, L = p.v1 - p.v0;
          for (let i = 0; i < n; i++) { const v0 = p.v0 + (i / n) * L, top = (i + 1) / n * ceil; box(i % 2 ? Bwood : Bwood, [p.u0, p.u1, v0, v0 + L / n + 0.01], Math.max(0, top - 0.24), top, woodC, RM.wood); box(Bw, [p.u0, p.u1, v0 - 0.005, v0 + 0.01], Math.max(0, top - 0.24), top - 0.03, white, RM.paint); }
          const open = p.u0 > Pn.hall.u0 + 0.1 ? p.u0 : p.u1;
          box(Bw, [open - 0.03, open + 0.03, p.v0, p.v1], 0, ceil * 0.25, white, RM.paint);
          for (let i = 0; i <= 8; i++) { const v = p.v0 + 0.1 + i / 8 * (L - 0.2), top = (v - p.v0) / L * ceil; box(Bw, [open - 0.02, open + 0.02, v - 0.02, v + 0.02], top, top + 0.9, white, RM.paint); }
          break;
        }
      }
    }
    // ----- the meshes -----
    const meshes = [];
    const add = (B, mat, order) => { const g = B.build(); if (!g.attributes.position.count) return null; const me = new THREE.Mesh(g, mat); if (order) me.renderOrder = order; scene.add(me); meshes.push(me); return me; };
    add(Bw, M.room); add(Bwood, M.wood); add(Bcar, M.carpet); add(Btile, M.tile); add(Bg, M.glow); add(Bm, M.moon, 3);
    const lamps = add(Bl, M.lamp); if (lamps) lamps.visible = false;
    // the panel's light: red while it's armed, green once it's off
    let led = null;
    if (C.alarm) { const Bq = new PBRBuilder(); box(Bq, [Pn.panel.u - 0.02, Pn.panel.u + 0.02, e + 0.04, e + 0.05], 1.38, 1.42, _c('#ffffff'), RM.paint); const g = Bq.build(); led = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff2a1a })); scene.add(led); meshes.push(led); }
    // ----- what's solid: the walls (the house's own box out of the way), the furniture -----
    const boxes = [];
    const solid = (r, y0, y1, kind) => { const A = this.A(C, r[0], r[1], r[2], r[3]), b = { x0: A.x0, x1: A.x1, z0: A.z0, z1: A.z1, h: Y + y1, kind, isBox: true }; if (y0 > 0) b.y0 = Y + y0; Grid.add(b, b.x0, b.z0, b.x1, b.z1); boxes.push(b); return b; };
    for (const w of Pn.walls) solid([w.u0, w.u1, w.v0, w.v1], w.y0 || 0, ceil + 0.4, 'bldg');
    const furn = [];
    for (const p of Pn.pieces) { if (p.solid === false || p.kind === 'rug') continue; const b = solid([p.u0, p.u1, p.v0, p.v1], 0, p.kind === 'stairs' ? ceil + 0.4 : p.h, p.kind === 'stairs' ? 'bldg' : 'solid'); b.piece = p; if (p.kind !== 'stairs') furn.push(b); }
    const hb = C.h.box, hbDead = hb ? !!hb.dead : true;
    if (hb) hb.dead = true;
    // ----- what's worth taking -----
    const loot = [];
    for (const it of Pn.loot) {
      if (it.taken) continue;
      const [x, z] = this.W(C, it.u, it.v), Lt = Object.assign({}, it, { src: it, x, z });
      if (it.at) { const [ax, az] = this.W(C, it.at[0], it.at[1]); Lt.ax = ax; Lt.az = az; } else { Lt.ax = x; Lt.az = z; }
      if (!it.search || it.jbox) { Lt.mesh = this.itemMesh(it.jbox ? 'jbox' : it.kind, it, R); Lt.mesh.position.set(x, Y + it.y, z); Lt.mesh.rotation.y = this.H(C, it.dir[0], it.dir[1]); scene.add(Lt.mesh); }
      loot.push(Lt);
    }
    this.room = { C, Pn, meshes, boxes, furn, loot, lamps, led, hb, hbDead, lampGlow };
    this.setLed();
  },
  setLed() { const r = this.room; if (!r || !r.led) return; const a = r.C.st.alarm; r.led.material.color.set(a === 'off' ? 0x2aff5a : a === 'count' || a === 'ring' ? 0xff2a1a : 0xffa020); },
  // a thing worth taking, in its own frame (x across, y up, z out the front), the origin at the middle of its base
  // (a painting's: its middle)
  itemMesh(kind, it, R) {
    const B = new PBRBuilder(), G = new PBRBuilder(), c = h => _c(h);
    const bx = (Bq, x0, x1, y0, y1, z0, z1, col, rm) => Bq.box(x0, x1, y0, y1, z0, z1, col, rm);
    switch (kind) {
      case 'tv':
        bx(B, -0.18, 0.18, 0, 0.02, -0.12, 0.12, c('#1a1a1c'), RM.metal); bx(B, -0.04, 0.04, 0.02, 0.12, -0.03, 0.0, c('#1a1a1c'), RM.metal);
        bx(B, -0.6, 0.6, 0.08, 0.78, -0.035, 0.03, c('#141416'), [0.3, 0.4]); bx(B, -0.57, 0.57, 0.1, 0.76, 0.03, 0.034, c('#0a0e16'), [0.08, 0.6]);
        bx(G, 0.5, 0.515, 0.085, 0.095, 0.03, 0.04, c('#ff2020').multiplyScalar(0.8), RM.paint);
        break;
      case 'console': bx(B, -0.16, 0.16, 0, 0.07, -0.13, 0.13, c('#16171a'), [0.35, 0.3]); bx(G, -0.12, 0.08, 0.03, 0.035, 0.13, 0.135, c('#3a8aff'), RM.paint); break;
      case 'laptop': bx(B, -0.17, 0.17, 0, 0.022, -0.12, 0.12, c('#b8bcc2'), [0.3, 0.8]); bx(B, -0.04, 0.04, 0.022, 0.023, -0.02, 0.02, c('#e8eaec'), [0.2, 0.9]); break;
      case 'camera': bx(B, -0.07, 0.07, 0, 0.09, -0.035, 0.035, c('#18181a'), [0.4, 0.3]); bx(B, -0.035, 0.035, 0.012, 0.078, 0.035, 0.1, c('#26272a'), [0.3, 0.5]); bx(B, -0.025, 0.025, 0.022, 0.068, 0.1, 0.102, c('#3a4a6a'), RM.glass); break;
      case 'tablet': bx(B, -0.12, 0.12, 0, 0.009, -0.085, 0.085, c('#1a1a1c'), [0.15, 0.5]); break;
      case 'jbox': bx(B, -0.11, 0.11, 0, 0.1, -0.075, 0.075, c('#6a3a2a'), RM.wood); bx(B, -0.02, 0.02, 0.06, 0.085, 0.075, 0.08, c('#d8b860'), RM.metal); break;
      case 'painting': {
        const fr = c(['#b8963a', '#3a2a1e', '#e8e4da', '#2a2a2c'][Math.floor(R() * 4)]), art = it.art || 0;
        bx(B, -0.5, 0.5, -0.38, 0.38, 0, 0.05, fr, [0.4, art === 0 ? 0.6 : 0]);
        const cv = (x0, x1, y0, y1, col) => bx(B, x0, x1, y0, y1, 0.05, 0.052, c(col), RM.paint);
        if (art === 1) { cv(-0.44, 0.44, -0.32, 0.32, '#e8e0d0'); for (let k = 0; k < 6; k++) { const x = -0.4 + R() * 0.6, y = -0.28 + R() * 0.4; bx(B, x, x + 0.08 + R() * 0.2, y, y + 0.06 + R() * 0.18, 0.052, 0.054, c(['#c83a2a', '#2a4a9a', '#e8b83a', '#1a1a1a', '#3a8a5a'][k % 5]), RM.paint); } }
        else if (art === 3) { cv(-0.44, 0.44, -0.32, 0.32, '#3a3028'); bx(B, -0.14, 0.14, -0.32, 0.02, 0.052, 0.054, c('#2a3a5a'), RM.paint); bx(B, -0.09, 0.09, 0.0, 0.2, 0.052, 0.054, c('#c8a088'), RM.paint); }
        else { cv(-0.44, 0.44, 0.02, 0.32, art === 2 ? '#e8c890' : '#8ab0d0'); cv(-0.44, 0.44, -0.12, 0.02, art === 2 ? '#3a6a8a' : '#2a5a7a'); cv(-0.44, 0.44, -0.32, -0.12, art === 4 ? '#8a7a4a' : '#c8b080'); bx(B, -0.3, 0.1, 0.02, 0.1, 0.052, 0.054, c('#5a6a4a'), RM.paint); bx(B, 0.18, 0.26, 0.18, 0.26, 0.052, 0.054, c(art === 2 ? '#ff9a4a' : '#f4f0e0'), RM.paint); }
        break;
      }
    }
    const g = new THREE.Group(), M = this.matsGet();
    const gb = B.build(); g.add(new THREE.Mesh(gb, M.room));
    if (G.p.length) g.add(new THREE.Mesh(G.build(), M.glow));
    return g;
  },
  teardown() {
    const r = this.room; if (!r) return;
    const C = r.C;
    for (const m of r.meshes) { scene.remove(m); m.geometry.dispose(); if (m === r.led) m.material.dispose(); }
    for (const b of r.boxes) { b.dead = true; this.gridDrop(b); }
    for (const Lt of r.loot) if (Lt.mesh && !(this.carry && this.carry.mesh === Lt.mesh)) this.dropMesh(Lt.mesh);
    if (r.hb) r.hb.dead = r.hbDead;
    // whoever was up: they find the door you left by, and call it in (unless they already have)
    if (C.res) {
      const p = C.res.p, st = C.st;
      if (!p.removed && !p.dead && st.woke && !st.reported && st.callT <= 0) st.callT = 10;
      this.torchOff(C.res);
      if (!p.removed) p.remove();
      C.res = null;
    }
    this.room = null;
  },
  dropMesh(m) { if (!m) return; scene.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); },
  gridDrop(o) {
    const c = Grid.cell;
    for (let ix = Math.floor(o.x0 / c); ix <= Math.floor(o.x1 / c); ix++) for (let iz = Math.floor(o.z0 / c); iz <= Math.floor(o.z1 / c); iz++) {
      const a = Grid.map.get(Grid.k(ix, iz)); if (!a) continue;
      const i = a.indexOf(o); if (i >= 0) a.splice(i, 1);
    }
  },
  // ---------- getting in ----------
  entryAt() {
    const Pl = Player;
    if (Pl.vehicle || Pl.state !== 'foot' || this.inside) return null;
    for (const C of this.cands) {
      if (d2(Pl.x, Pl.z, C.cx, C.cz) > 30 * 30) continue;
      const Pn = this.plan(C), st = C.st;
      for (const en of Pn.entries) {
        if (en.kind === 'front' && !st.opened.front) continue;
        const [x, z] = this.W(C, en.out[0], en.out[1]);
        if (d2(x, z, Pl.x, Pl.z) < 1.15 * 1.15) return { C, en };
      }
    }
    return null;
  },
  canEnter(C) { return this.isNight() || (C.st.entered && Time.hour < BURGLARY.dawn + 0.5); },
  entryMenu(C, en) {
    if (!this.canEnter(C)) { HUD.toast('Not in daylight. Come back after ten at night.'); return; }
    if (C.st.opened[en.kind]) { this.enter(C, en); return; }
    const win = en.kind === 'win';
    HUD.openShop('custom', {
      title: win ? 'A ground-floor window' : 'The back door',
      sub: win ? 'Work the latch with a pick: quiet, if your hand is steady. Or put an elbow through the glass: quick, and loud.' : 'Pick the lock: quiet, if your hand is steady. Or kick it in: quick, and loud.',
      items: () => [
        { id: 'pick', name: win ? 'Pick the latch' : 'Pick the lock', desc: 'A short timing game. A slip scrapes; three and the pick snaps', price: 0, btnText: 'Pick', keepOpen: false, custom: () => Game.later(0.02, () => this.startPick(C, en)) },
        { id: 'force', name: win ? 'Smash the glass' : 'Kick it in', desc: win ? 'In at once, and the whole street hears it' : 'Two kicks and you\'re in. Loud', price: 0, btnText: 'Force', keepOpen: false, custom: () => this.force(C, en) },
      ],
    });
  },
  force(C, en) {
    const win = en.kind === 'win', [x, z] = this.W(C, en.out[0], en.out[1]);
    if (win) { Audio.shatter && Audio.shatter(x, z, 1); } else { Audio.thud && Audio.thud(x, z); Audio.thud && Game.later(0.25, () => Audio.thud(x, z)); }
    this.noise(C, win ? BURGLARY.noise.smash : BURGLARY.noise.kick);
    C.st.forced = true;
    HUD.toast(win ? 'The glass goes in with a crash.' : 'Two kicks and the door bangs open.');
    this.enter(C, en);
  },
  enter(C, en) {
    const Pl = Player, crouch = Pl.crouch;
    if (this.inside) this.out(this.cur, null);
    this.cur = C; C.st.opened[en.kind] = true;
    this.build(C);
    const [x, z] = this.W(C, en.in[0], en.in[1]), h = this.H(C, -en.dout[0], -en.dout[1]);
    Pl.place(x, z, h); Pl.crouch = crouch;
    CameraRig.yaw = h + Math.PI; CameraRig.pitch = 0.2; CameraRig.init = false;
    Game.fade(0.45);
    Audio.door && Audio.door(true, x, z);
    this.inside = true;
    const st = C.st;
    if (!st.entered) { st.entered = true; HUD.hint('burgIn', 'Inside. The NOISE bar is how close you are to waking them: crouch (Ctrl) to creep, don\'t run, don\'t bump into things. E takes what\'s worth taking.'); }
    if (st.alarm === 'set') { st.alarm = 'count'; st.alarmT = BURGLARY.alarmT; st.beep = 0; HUD.big('Beep. Beep. Beep.', `The alarm: ${BURGLARY.alarmT} seconds to key in the code at the panel by the front door`, 'bad'); this.setLed(); }
    // (they heard you get in, or they were up anyway: someone's waiting in the hall)
    if (C.home && st.woke && !C.res && !st.reported) this.spawnRes(C, 'up');
  },
  // out (through a door or the window, or any other way: e null), the house taken down behind you
  out(C, en) {
    const Pl = Player, crouch = Pl.crouch;
    this.teardown();
    this.inside = false;
    if (this.mini) this.closeMini(true);
    if (en) {
      const [x, z] = this.W(C, en.out[0], en.out[1]), h = this.H(C, en.dout[0], en.dout[1]);
      Pl.place(x, z, h); Pl.crouch = crouch;
      CameraRig.yaw = h + Math.PI; CameraRig.init = false;
      Game.fade(0.45);
      Audio.door && Audio.door(false, x, z);
      C.st.opened[en.kind] = true;
    }
    this.cur = null;
    if (C.st.haul > 0 && !C.st.toldHaul) { C.st.toldHaul = true; HUD.toast(`Out with ${fmtMoney(C.st.haul)} worth from the house`); }
  },
  // ---------- the minigames: the lock, the alarm panel ----------
  startPick(C, en) {
    const K = BURGLARY, rich = C.rich ? 1 : 0;
    this.mini = { kind: 'pick', C, en, pins: K.pins[rich], set: 0, miss: 0, pos: 0.05, dir: 1, speed: K.sweep[rich], t: 0, flash: 0, msg: '' };
    this.mini.zone = this.zoneFor(this.mini);
    const Pl = Player, h = this.H(C, -en.dout[0], -en.dout[1]);
    Pl.h = h; Pl.vx = Pl.vz = 0; Pl.crouch = true;
    Game.holdControls = true;
    Input.releasePointer && Input.releasePointer();
    this.miniShow();
  },
  zoneFor(M) { const w = BURGLARY.zone[M.C.rich ? 1 : 0], c = 0.15 + Math.random() * (0.7 - w); return [c, c + w]; },
  pickPress() {
    const M = this.mini; if (!M || M.kind !== 'pick') return;
    const z = M.zone;
    if (M.pos >= z[0] && M.pos <= z[1]) {
      M.set++; Audio.click && Audio.click(0.6, 1.6);
      if (M.set >= M.pins) { const C = M.C, en = M.en; this.closeMini(); HUD.toast('Click. The lock gives.'); this.enter(C, en); return; }
      M.zone = this.zoneFor(M); M.speed *= 1.08; M.msg = `Pin ${M.set} of ${M.pins} set`;
    } else {
      M.miss++; M.flash = 0.35; Audio.click && Audio.click(1, 0.55);
      this.noise(M.C, BURGLARY.noise.miss);
      M.msg = 'It slips. That scraped.';
      if (M.miss >= 3) { const C = M.C; this.noise(C, BURGLARY.noise.snap); this.closeMini(); HUD.toast('The pick snaps with a crack. Try again, or force it.'); }
    }
  },
  startPad(C) {
    const code = [];
    for (let i = 0; i < 4; i++) code.push(Math.floor(Math.random() * 10));
    this.mini = { kind: 'pad', C, code, typed: [], tries: 0, phase: 'show', t: 0, msg: 'Watch the keys: the panel flashes its code' };
    const Pl = Player;
    Pl.h = this.H(C, 0, -1); Pl.vx = Pl.vz = 0;
    Game.holdControls = true;
    Input.releasePointer && Input.releasePointer();
    this.miniShow();
  },
  padPress(n) {
    const M = this.mini; if (!M || M.kind !== 'pad' || M.phase !== 'type') return;
    M.typed.push(n); Audio.click && Audio.click(0.5, 1.3); M.lit = n; M.litT = 0.18;
    if (n !== M.code[M.typed.length - 1]) {
      M.tries++;
      if (M.tries >= 2) { const C = M.C; this.closeMini(); HUD.toast('Wrong code. The panel screams.'); this.ring(C); return; }
      M.typed = []; M.phase = 'show'; M.t = 0; M.msg = 'Wrong. It flashes the code again: last chance';
      Audio.dry && Audio.dry();
      return;
    }
    if (M.typed.length >= M.code.length) {
      const C = M.C, st = C.st, was = st.alarm;
      this.closeMini();
      st.alarm = 'off'; this.setLed();
      Audio.pass && Audio.pass();
      HUD.toast(was === 'ring' ? 'The siren stops. The police are still on their way.' : 'A little green light. The alarm\'s off.');
    }
  },
  key(code) {
    const M = this.mini; if (!M) return false;
    if (code === 'Escape') { this.closeMini(true); return true; }
    if (M.kind === 'pick') { if (code === 'Space' || code === 'Enter' || code === 'KeyE') this.pickPress(); }
    else { const m = /^(?:Digit|Numpad)(\d)$/.exec(code); if (m) this.padPress(+m[1]); }
    return true;
  },
  closeMini(quit) {
    const M = this.mini; if (!M) return;
    this.mini = null;
    Game.holdControls = false;
    if (this.el) this.el.style.display = 'none';
    if (quit && M.kind === 'pick') HUD.toast('You back off from the lock.');
    if (!IS_TOUCH && Input.requestLock && Game.state === 'play') Input.requestLock();
  },
  miniTick(dt) {
    const M = this.mini;
    if (Game.over || Player.rag || Player.vehicle || HUD.shopOpen) { this.closeMini(); return; }
    M.t += dt; if (M.flash > 0) M.flash -= dt; if (M.litT > 0) M.litT -= dt;
    if (M.kind === 'pick') {
      M.pos += M.dir * M.speed * dt;
      if (M.pos > 1) { M.pos = 2 - M.pos; M.dir = -1; }
      if (M.pos < 0) { M.pos = -M.pos; M.dir = 1; }
    } else if (M.phase === 'show') {
      const i = Math.floor(M.t / 0.6);
      M.show = i < M.code.length && M.t % 0.6 < 0.45 ? M.code[i] : -1;
      if (M.t > M.code.length * 0.6 + 0.2) { M.phase = 'type'; M.show = -1; M.msg = 'Key it in (the number keys, or click)'; }
    }
    this.miniDraw();
  },
  miniShow() {
    if (!this.el) {
      const el = this.el = document.createElement('div');
      el.style.cssText = 'position:fixed;left:50%;top:60%;transform:translate(-50%,-50%);display:none;flex-direction:column;align-items:center;gap:6px;z-index:60;font:600 15px "Barlow Semi Condensed",Arial,sans-serif;color:#fff;text-shadow:0 1px 3px #000';
      el.innerHTML = '<canvas width="380" height="230" style="max-width:92vw;border-radius:10px;box-shadow:0 10px 40px rgba(0,0,0,.6);cursor:pointer;touch-action:none"></canvas><div></div>';
      document.body.appendChild(el);
      const cv = el.querySelector('canvas');
      cv.addEventListener('pointerdown', ev => { const r = cv.getBoundingClientRect(); this.miniClick((ev.clientX - r.left) / r.width * 380, (ev.clientY - r.top) / r.height * 230); });
    }
    this.el.style.display = 'flex';
    this.miniDraw();
  },
  padKeyRect(n) { const i = n === 0 ? 10 : n - 1, c = i % 3, r = Math.floor(i / 3); return [128 + c * 44, 62 + r * 40, 38, 34]; },
  miniClick(x, y) {
    const M = this.mini; if (!M) return;
    if (M.kind === 'pick') { this.pickPress(); return; }
    for (let n = 0; n <= 9; n++) { const [a, b, w, h] = this.padKeyRect(n); if (x >= a && x <= a + w && y >= b && y <= b + h) { this.padPress(n); return; } }
  },
  miniDraw() {
    const M = this.mini, el = this.el; if (!M || !el) return;
    const g = el.querySelector('canvas').getContext('2d'), Wd = 380, Ht = 230;
    g.clearRect(0, 0, Wd, Ht);
    g.fillStyle = 'rgba(14,16,20,0.92)'; g.fillRect(0, 0, Wd, Ht);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (M.kind === 'pick') {
      g.fillStyle = '#e0c27a'; g.font = '800 20px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(M.en.kind === 'win' ? 'PICKING THE LATCH' : 'PICKING THE LOCK', Wd / 2, 26);
      for (let i = 0; i < M.pins; i++) { const x = Wd / 2 + (i - (M.pins - 1) / 2) * 34; g.beginPath(); g.arc(x, 62, 11, 0, TAU); g.fillStyle = i < M.set ? '#e8c47a' : '#3a3c42'; g.fill(); g.strokeStyle = '#8a8c92'; g.lineWidth = 2; g.stroke(); }
      const x0 = 30, x1 = Wd - 30, y = 110;
      g.fillStyle = M.flash > 0 ? '#5a2020' : '#2a2c32'; g.fillRect(x0, y, x1 - x0, 26);
      g.fillStyle = '#3aa860'; g.fillRect(x0 + M.zone[0] * (x1 - x0), y, (M.zone[1] - M.zone[0]) * (x1 - x0), 26);
      const nx = x0 + M.pos * (x1 - x0);
      g.fillStyle = '#f4f0e6'; g.fillRect(nx - 2, y - 8, 4, 42);
      for (let i = 0; i < 3; i++) { g.fillStyle = i < M.miss ? '#e04a3a' : '#3a3c42'; g.fillRect(Wd / 2 - 36 + i * 26, 156, 20, 8); }
      g.fillStyle = '#d8d4cc'; g.font = '600 14px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText(M.msg || 'Space (or click) when the pick is in the green', Wd / 2, 184);
      g.fillStyle = '#9a968c'; g.font = '600 12px "Barlow Semi Condensed", Arial, sans-serif'; g.fillText('Esc to back off', Wd / 2, 208);
    } else {
      const st = M.C.st;
      g.fillStyle = '#e8e6e0'; g.fillRect(110, 10, 160, 210);
      g.fillStyle = '#1a2a22'; g.fillRect(122, 20, 136, 34);
      g.fillStyle = st.alarm === 'ring' ? '#ff6a5a' : '#7aff9a'; g.font = '700 15px "Courier New", monospace';
      g.fillText(st.alarm === 'ring' ? 'ALARM' : `ENTRY ${Math.max(0, Math.ceil(st.alarmT))}s`, 190, 30);
      g.fillText(M.code.map((d, i) => i < M.typed.length ? '*' : '_').join(' '), 190, 46);
      for (let n = 0; n <= 9; n++) {
        const [a, b, w, h] = this.padKeyRect(n), lit = (M.phase === 'show' && M.show === n) || (M.litT > 0 && M.lit === n);
        g.fillStyle = lit ? '#6aff8a' : '#c8c6c0'; g.fillRect(a, b, w, h);
        g.fillStyle = '#1a1a1c'; g.font = '800 18px Arial'; g.fillText(String(n), a + w / 2, b + h / 2 + 1);
      }
      g.fillStyle = '#f4f0e6'; g.font = '600 13px "Barlow Semi Condensed", Arial, sans-serif';
      el.lastChild.textContent = M.msg;
    }
    if (M.kind === 'pick') el.lastChild.textContent = '';
  },
  // ---------- the noise you make, and who hears it ----------
  noise(C, amt) {
    const st = C.st;
    st.noise = Math.min(160, st.noise + amt);
    if (this.inside && this.cur === C) { const Pl = Player; st.heard = this.L(C, Pl.x, Pl.z); }
    if (st.noise >= 100 * C.sleep) this.wake(C);
  },
  wake(C) {
    const st = C.st;
    if (st.woke) return;
    st.woke = true;
    if (!C.home) { if (st.neigh < 0) { st.neigh = 9; HUD.toast('Next door a dog starts barking. A light comes on.'); } return; }
    st.lights = Math.max(st.lights, 0.35);
    if (!this.room || this.cur !== C) { if (!st.reported && st.callT <= 0) st.callT = 7; HUD.toast('A light comes on upstairs. They heard that.'); return; }
    this.spawnRes(C, st.alarm === 'ring' ? 'alarm' : 'noise');
  },
  insideTick(C, dt) {
    const Pl = Player, r = this.room, K = BURGLARY.noise, st = C.st;
    if (!r) return;
    // (out some other way: a teleport, the hospital, the cells)
    const [u, v] = this.L(C, Pl.x, Pl.z);
    if (Pl.vehicle || u < -0.4 || u > C.W + 0.4 || v < -0.4 || v > C.D + 0.4) { this.out(C, null); return; }
    const sp = Math.hypot(Pl.vx, Pl.vz), here = this.roomAt(C, u, v), k = r.Pn.sleepRoom && here === r.Pn.sleepRoom && !st.woke ? 2 : 1;
    if (sp > 0.4 && Pl.state === 'foot' && !this.mini) {
      const rate = Pl.crouch ? K.crouch : (sp > 5.8 || Pl.sprinting) ? K.sprint : K.walk;
      this.noise(C, rate * dt * k * (this.carry ? 1.3 : 1));
    }
    // bumping into the furniture (not creeping)
    if ((this.bumpT = (this.bumpT || 0) - dt) <= 0 && sp > 1.9) {
      for (const b of r.furn) {
        const qx = clamp(Pl.x, b.x0, b.x1), qz = clamp(Pl.z, b.z0, b.z1);
        if (d2(qx, qz, Pl.x, Pl.z) < 0.44 * 0.44 && ((qx - Pl.x) * Pl.vx + (qz - Pl.z) * Pl.vz) > 0) { this.bumpT = 0.9; this.noise(C, K.bump * k); Audio.thud && Audio.thud(Pl.x, Pl.z); this.lastBump = b.piece && b.piece.kind; break; }
      }
    }
    if (Pl.vault && !this.vaulting) this.noise(C, K.vault);
    this.vaulting = !!Pl.vault;
    if (Pl.lastShot !== undefined && Pl.lastShot > (this.shotSeen || -1) && Game.time - Pl.lastShot < 0.5) { this.shotSeen = Pl.lastShot; this.noise(C, K.shot); }
    st.noise = Math.max(0, st.noise - K.decay * dt);
    // half past five: the house wakes up anyway
    if (!st.dawn && Time.hour >= BURGLARY.dawn && Time.hour < 12) this.dawn(C);
    this.resTick(C, dt);
    if (r.lamps) r.lamps.visible = st.lightK > 0.3;
  },
  dawn(C) {
    const st = C.st;
    st.dawn = true;
    HUD.toast('Half past five. The house is waking up.');
    if (C.home) {
      st.woke = true; st.lights = 1;
      if (!C.res) { this.spawnRes(C, 'dawn'); }
      if (C.res) { const Rs = C.res; Brain.bark(Rs.p, pick(BURGLARY.lines.dawn), 2.6, 'alarm'); const Pn = C.plan; this.goTo(C, Rs.p, [(Pn.kitchen.u0 + Pn.kitchen.u1) / 2, (Pn.kitchen.v0 + Pn.kitchen.v1) / 2]); Rs.mode = 'come'; Rs.t = 0; }
    } else if (st.neigh < 0 && !st.reported) st.neigh = 7;
  },
  // ---------- whoever's at home: down with a flashlight to look ----------
  spawnRes(C, why) {
    if (C.res || !this.room) return;
    const Pn = C.plan, st = C.st;
    const at = why === 'up' ? [(Pn.hall.u0 + Pn.hall.u1) / 2, Math.max(BURGLARY.e + 1.6, Pn.vs * 0.5)] : Pn.stairs ? Pn.stairs.foot : (Pn.bedSide || [(Pn.bedroom.u0 + Pn.bedroom.u1) / 2, (Pn.bedroom.v0 + Pn.bedroom.v1) / 2]);
    const [x, z] = this.W(C, at[0], at[1]), R = mulberry32(C.seed + 5);
    const look = fillLook({ fem: C.fem, age: lerp(0.25, 0.65, R()), wealth: C.rich ? 2 : 1, shirt: ['#d9d4cb', '#9bb0c8', '#c9b8d6', '#e6dccb', '#8c9a8a'][Math.floor(R() * 5)], pants: ['#3a4152', '#5a5f6a', '#2c3038'][Math.floor(R() * 3)], jacket: false, hat: false, glasses: R() < 0.3, phone: false, backpack: false, carry: null, dress: false, skirt: null, shorts: R() < 0.4, seed: C.seed });
    const p = Peds.spawnAt(x, z, { state: 'stand', tag: 'burglary', noMind: true, force: true, h: this.H(C, 0, -1), look });
    p.curious = false; p.speed = why === 'alarm' || why === 'up' ? 2.0 : 1.45; p.timer = 1e9; p.standH = p.h; p.wantH = p.h; p.y = C.y;
    const Rs = C.res = { p, mode: 'come', t: 0, looked: 0, seeT: 0.6, torch: null, from: at };
    st.lights = Math.max(st.lights, why === 'dawn' ? 1 : 0.35);
    const L = BURGLARY.lines;
    if (why !== 'dawn') Brain.bark(p, pick(why === 'alarm' ? L.alarm : why === 'up' ? L.search : L.wake), 2.6, 'alarm');
    if (why !== 'dawn') this.goTo(C, p, st.heard || this.L(C, Player.x, Player.z));
    this.torchOn(Rs);
  },
  goTo(C, p, to) {
    const [pu, pv] = this.L(C, p.x, p.z), a = this.roomAt(C, pu, pv), b = this.roomAt(C, to[0], to[1]), pts = [];
    if (a && b && a !== b) {
      const prev = new Map([[a, null]]), q = [a];
      while (q.length) { const r = q.shift(); if (r === b) break; for (const d of r.doors) { const o = d.a === r ? d.b : d.a; if (!prev.has(o)) { prev.set(o, [r, d]); q.push(o); } } }
      const chain = []; let r = b;
      while (prev.get(r)) { const [pr, d] = prev.get(r); chain.unshift([pr, d]); r = pr; }
      for (const [fr, d] of chain) {
        if (d.axis === 'u') { const before = fr.v1 <= d.w0 + 0.01; pts.push([d.c, before ? d.w0 - 0.6 : d.w1 + 0.6], [d.c, before ? d.w1 + 0.6 : d.w0 - 0.6]); }
        else { const before = fr.u1 <= d.w0 + 0.01; pts.push([before ? d.w0 - 0.6 : d.w1 + 0.6, d.c], [before ? d.w1 + 0.6 : d.w0 - 0.6, d.c]); }
      }
    }
    pts.push(to);
    let tg = null;
    for (let i = pts.length - 1; i >= 0; i--) { const [x, z] = this.W(C, pts[i][0], pts[i][1]); tg = tg ? { x, z, next: tg } : { x, z, then: 'stand' }; }
    p.target = tg; p.state = 'goto'; p.lastDD = undefined; p.stuckT = 0;
  },
  resTick(C, dt) {
    const Rs = C.res; if (!Rs) return;
    const p = Rs.p, st = C.st, L = BURGLARY.lines;
    if (p.removed) { this.torchOff(Rs); C.res = null; return; }
    const down = p.dead || p.rag || p.state === 'fly' || p.state === 'down' || p.state === 'getup';
    this.torchTick(C, Rs, !down);
    if (down) return;
    Rs.t += dt;
    if (!p.gunType) { p.anim.reach = 1; p.anim.reachArm = 0; }
    if (Rs.mode !== 'spotted' && Rs.mode !== 'bed' && (Rs.seeT -= dt) <= 0) { Rs.seeT = 0.15; if (this.sees(C, p)) { this.spotted(C); return; } }
    switch (Rs.mode) {
      case 'come':
        if (p.state === 'stand' || (p.state === 'goto' && (p.stuckT || 0) > 2.5)) { p.state = 'stand'; Rs.mode = 'look'; Rs.t = 0; Rs.h0 = p.h; if (Math.random() < 0.7) Brain.bark(p, pick(L.search), 2.4); }
        break;
      case 'look':
        p.standH = Rs.h0 + Math.sin(Rs.t * 1.5) * 1.15; p.state = 'stand';
        if (Rs.t > BURGLARY.search) {
          Rs.looked++;
          const [pu, pv] = this.L(C, p.x, p.z), here = this.roomAt(C, pu, pv), nb = here ? here.doors.map(d => d.a === here ? d.b : d.a).filter(r => r.kind !== 'garage') : [];
          if (Rs.looked >= 2 || !nb.length || C.st.alarm === 'ring' || st.dawn) {
            if (st.alarm === 'ring' || st.dawn) { Rs.t = 0; break; }
            Brain.bark(p, pick(L.giveUp), 2.4); Rs.mode = 'bed'; st.lights = 0.15; this.goTo(C, p, Rs.from);
          } else { const r = nb[Math.floor(Math.random() * nb.length)]; this.goTo(C, p, [(r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2]); Rs.mode = 'come'; Rs.t = 0; }
        }
        break;
      case 'bed':
        if (p.state === 'stand' || Rs.t > 25) { this.torchOff(Rs); p.remove(); C.res = null; st.woke = false; st.lights = 0; st.noise = 100 * C.sleep * 0.55; HUD.toast('They\'ve gone back to bed. They\'ll sleep lighter now.'); }
        break;
      case 'spotted':
        if (Rs.hiding && p.state === 'stand') { p.standH = Math.atan2(Player.x - p.x, Player.z - p.z); if (!Rs.said && st.callT > 0) { Rs.said = true; Brain.bark(p, pick(L.call), 3, 'call'); } }
        break;
    }
  },
  // can they see you: close by, in the beam, or anywhere in front of them with the lights on; not crouched behind something
  sees(C, p) {
    const Pl = Player, dx = Pl.x - p.x, dz = Pl.z - p.z, d = Math.hypot(dx, dz);
    if (d > 12 || Pl.state === 'act') return false;
    if (d < 1.2) return true;
    if (!lineOfSight(p.x, p.z, Pl.x, Pl.z)) return false;
    if (Pl.crouch && this.behind(p.x, p.z, Pl.x, Pl.z)) return false;
    const ang = Math.abs(wrapAngle(Math.atan2(dx, dz) - p.h)), lit = C.st.lightK > 0.6;
    if (ang < 0.42 && d < 9.5) return true;
    if (lit && ang < 1.05) return true;
    return ang < 1.1 && d < (Pl.crouch ? 2.0 : 3.4);
  },
  // (something waist-high between them and you, and you right behind it)
  behind(ax, az, bx, bz) {
    const r = this.room; if (!r) return false;
    for (const b of r.furn) {
      if (b.h - r.C.y < 0.7) continue;
      const qx = clamp(bx, b.x0, b.x1), qz = clamp(bz, b.z0, b.z1);
      if (d2(qx, qz, bx, bz) > 1.3 * 1.3) continue;
      let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az;
      for (const [o, dd, lo, hi] of [[ax, dx, b.x0, b.x1], [az, dz, b.z0, b.z1]]) {
        if (Math.abs(dd) < 1e-9) { if (o < lo || o > hi) { t0 = 2; break; } continue; }
        let a = (lo - o) / dd, c = (hi - o) / dd; if (a > c) [a, c] = [c, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      }
      if (t0 <= t1 && t0 < 1) return true;
    }
    return false;
  },
  spotted(C) {
    const Rs = C.res, p = Rs.p, st = C.st, L = BURGLARY.lines, masked = typeof Mask !== 'undefined' && Mask.on;
    Rs.mode = 'spotted'; Rs.t = 0; st.lights = 1; st.seen = true; st.maskedSeen = masked;
    Audio.spotted && Audio.spotted();
    if (C.armed) { p.arm('pistol', { acc: 0.55, dmg: 0.32, cover: 0 }); p.hostile = true; p.aggro = 99; p.state = 'gunfight'; Brain.bark(p, pick(L.armed), 2.6, 'angry'); }
    else if (C.tough) { p.state = 'fight'; p.aggro = 30; Brain.bark(p, pick(L.tough), 2.4, 'angry'); }
    else { Brain.bark(p, pick(L.spotted), 2.4, 'alarm'); p.speed = 2.3; Rs.hiding = true; this.goTo(C, p, Rs.from); }
    if (!st.reported && st.callT <= 0) st.callT = C.armed || C.tough ? BURGLARY.callT[1] : BURGLARY.callT[0];
    HUD.toast(masked ? 'They\'ve seen you. The mask hides your face.' : 'They\'ve seen you, and your face.');
  },
  report(C, who) {
    const st = C.st; if (st.reported) return;
    st.reported = true; st.callT = 0;
    // (only someone who saw you can say what you look like: the alarm company and the neighbours can't)
    const masked = who === 'them' && st.seen ? !!st.maskedSeen : true;
    Police.report('burglary', C.cx, C.cz, undefined, undefined, masked);
    HUD.toast(who === 'alarm' ? 'The alarm company has called the police' : who === 'neighbour' ? 'A neighbour has called the police' : !st.seen ? 'They\'ve called the police about a break-in' : masked ? 'They\'ve called the police: a burglar in a mask' : 'They\'ve called the police, and they saw your face');
  },
  ring(C) {
    const st = C.st; if (st.alarm === 'ring') return;
    st.alarm = 'ring'; st.ringT = BURGLARY.ringT; st.ringBeep = 0; st.lights = Math.max(st.lights, 0.6);
    this.setLed();
    HUD.big('Alarm!', 'The siren\'s going. The alarm company calls the police', 'bad');
    this.report(C, 'alarm');
    this.noise(C, 200);
  },
  // ---------- the flashlight: in the left hand, the beam in the air, the pool of light where it lands ----------
  torchOn(Rs) {
    const M = this.matsGet();
    if (!this.torchGeo) { this.torchGeo = { body: new THREE.CylinderGeometry(0.022, 0.026, 0.2, 10).rotateX(Math.PI / 2), lens: new THREE.CircleGeometry(0.024, 10), beam: new THREE.CylinderGeometry(0.03, 1, 1, 16, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2), spot: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) }; }
    const G = this.torchGeo, g = new THREE.Group();
    const body = new THREE.Mesh(G.body, M.torch), lens = new THREE.Mesh(G.lens, M.lens); lens.position.z = 0.101; body.add(lens);
    const beam = new THREE.Mesh(G.beam, M.beam), spot = new THREE.Mesh(G.spot, M.spot);
    beam.frustumCulled = false; spot.frustumCulled = false; beam.renderOrder = 4; spot.renderOrder = 3;
    g.add(body); scene.add(g); scene.add(beam); scene.add(spot);
    Rs.torch = { g, beam, spot };
  },
  torchOff(Rs) { const T = Rs && Rs.torch; if (!T) return; scene.remove(T.g); scene.remove(T.beam); scene.remove(T.spot); Rs.torch = null; },
  _tv: null,
  torchTick(C, Rs, on) {
    const T = Rs.torch; if (!T) return;
    const p = Rs.p, show = on && C.st.lightK < 0.85;
    T.g.visible = on; T.beam.visible = show; T.spot.visible = show;
    if (!on) return;
    const J = p.rig.pts, ex = J[J_ELL * 3], ey = J[J_ELL * 3 + 1], ez = J[J_ELL * 3 + 2], wx = J[J_WRL * 3], wy = J[J_WRL * 3 + 1], wz = J[J_WRL * 3 + 2];
    // (pointing the way they face, a little down, with the sweep of the arm)
    const pitch = -0.2 + Math.sin(this.t * 2.1 + p.id) * 0.04, yaw = p.h + Math.sin(this.t * 1.7 + p.id) * 0.06;
    const dx = Math.sin(yaw) * Math.cos(pitch), dy = Math.sin(pitch), dz = Math.cos(yaw) * Math.cos(pitch);
    const fl = Math.hypot(wx - ex, wy - ey, wz - ez) || 1, hx = wx + (wx - ex) / fl * 0.06, hy = wy + (wy - ey) / fl * 0.06, hz = wz + (wz - ez) / fl * 0.06;
    T.g.position.set(hx, hy, hz); T.g.rotation.set(-pitch, yaw, 0, 'YXZ');
    // how far: the floor, or a wall first
    const fy = C.y + 0.02, tf = dy < -0.01 ? (fy - hy) / dy : 12, tw = raycastStatic(hx, hy, hz, hx + dx * 12, hy + dy * 12, hz + dz * 12) * 12, len = clamp(Math.min(tf, tw), 0.4, 9);
    T.beam.position.set(hx + dx * 0.1, hy + dy * 0.1, hz + dz * 0.1); T.beam.rotation.set(-pitch, yaw, 0, 'YXZ');
    const rad = len * 0.24; T.beam.scale.set(rad, rad, len);
    if (tf <= tw + 0.05) { const sx = hx + dx * tf, sz = hz + dz * tf, s = clamp(tf * 0.62, 0.5, 3.6); T.spot.position.set(sx, fy, sz); T.spot.rotation.set(0, yaw, 0); T.spot.scale.set(s * 0.8, 1, s * 1.3); T.spot.visible = show; }
    else T.spot.visible = false;
  },
  // ---------- inside: the lights ----------
  lighting(dt) {
    const r = this.room, cp = camera.position;
    let inn = 0;
    if (r && this.inside) { const [u, v] = this.L(r.C, cp.x, cp.z); inn = u > 0.05 && u < r.C.W - 0.05 && v > 0.05 && v < r.C.D - 0.05 && cp.y < r.C.y + r.Pn.ceil + 0.4 ? 1 : 0; }
    this.camIn = damp(this.camIn, inn, 12, dt);
    if (this.camIn < 0.002) { if (this.cineOn) { this.cineOn = false; if (World.cine) World.cine.k = 0; } return; }
    this.cineOn = true;
    const Cn = World.cine || (World.cine = { k: 0, col: new THREE.Color(), gnd: new THREE.Color(), i: 0, dir: new THREE.Vector3(), ibl: 0.92 });
    const Lk = r ? r.C.st.lightK : 0, day = smooth01((Time.hour - BURGLARY.dawn) / 1.5) * (Time.hour < 12 ? 1 : 0);
    Cn.k = this.camIn;
    Cn.col.setRGB(lerp(0.52, 1.0, Lk), lerp(0.62, 0.86, Lk), lerp(1.0, 0.68, Lk));
    Cn.gnd.setRGB(lerp(0.1, 0.42, Lk), lerp(0.11, 0.32, Lk), lerp(0.16, 0.22, Lk));
    Cn.i = lerp(0.34, 1.2, Math.max(Lk, day));
    Cn.dir.set(0, 1, 0); Cn.ibl = 0.94;
    World.indoor = Math.max(World.indoor || 0, this.camIn);
    if (this.U) this.U.uFill.value.setRGB(lerp(0.016, 0.05, Lk), lerp(0.02, 0.04, Lk), lerp(0.032, 0.03, Lk));
    if (this.mats) this.mats.moon.opacity = 0.55 * (1 - 0.7 * Lk) * (1 - day);
  },
  clampCam(cam) {
    const r = this.room; if (!r || !this.inside) return;
    const C = r.C, p = cam.position, [u, v] = this.L(C, p.x, p.z), m = BURGLARY.e + 0.22;
    const uu = clamp(u, m, C.W - m), vv = clamp(v, m, C.D - m);
    if (uu !== u || vv !== v) { const [x, z] = this.W(C, uu, vv); p.x = x; p.z = z; }
    p.y = clamp(p.y, C.y + 0.5, C.y + r.Pn.ceil - 0.15);
  },
  // ---------- what's worth taking ----------
  lootNear() {
    const r = this.room, Pl = Player; if (!r) return null;
    const C = r.C, [pu, pv] = this.L(C, Pl.x, Pl.z), here = this.roomAt(C, pu, pv);
    let best = null, bd = 1e9;
    for (const Lt of r.loot) {
      if (Lt.src.taken || Lt.room !== here) continue;
      const reach = Lt.wall ? 1.25 : Lt.big ? 1.6 : 1.4, dd = d2(Lt.ax, Lt.az, Pl.x, Pl.z);
      if (dd > reach * reach || dd >= bd) continue;
      best = Lt; bd = dd;
    }
    return best;
  },
  lootText(Lt) {
    if (Lt.search) return `${Lt.verb || 'Search'} ${Lt.name}`;
    if (Lt.big) return this.carry ? `Your hands are full (the ${this.carry.g.name})` : Lt.kind === 'painting' ? 'Lift the painting off the wall (both hands)' : `Pick up the ${Lt.name} (both hands)`;
    return `Take the ${Lt.name}`;
  },
  pocketBulk() { return this.S().pockets.reduce((a, g) => a + (g.bulk || 0), 0); },
  goods(Lt, C, name, v, o = {}) { return Object.assign({ kind: Lt.kind, name, v, bulk: Lt.bulk || 0, big: !!Lt.big, t: this.hours(), from: C.label }, o); },
  take(Lt) {
    const r = this.room, C = r.C, S = this.S(), K = BURGLARY, it = Lt.src;
    if (Lt.search) {
      it.taken = true;
      this.noise(C, K.noise.search);
      Audio.click && Audio.click(0.5, 0.9);
      const got = [];
      if (Lt.cash > 0) { Game.addCash(Lt.cash); S.take += Lt.cash; got.push(fmtMoney(Lt.cash)); this.haul(C, Lt.cash); }
      for (const j of Lt.jewels || []) { S.pockets.push(this.goods(Lt, C, j.name, j.v, { kind: 'jewel', bulk: 0, big: false })); got.push(`a ${j.name}`); this.haul(C, j.v); }
      if (Lt.silver) { const v = Math.round(lerp(200, 600, Math.random()) * (C.rich ? 2 : 1) / 10) * 10; S.pockets.push(this.goods(Lt, C, 'set of silver cutlery', v, { kind: 'jewel', bulk: 0, big: false })); got.push('the good silver'); this.haul(C, v); }
      if (Lt.mesh) { this.dropMesh(Lt.mesh); Lt.mesh = null; }
      HUD.toast(got.length ? `In ${Lt.name}: ${got.length > 1 ? got.slice(0, -1).join(', ') + ' and ' + got[got.length - 1] : got[0]}` : `Nothing in ${Lt.name}.`);
      return;
    }
    if (Lt.big) {
      if (this.carry) { HUD.toast(`Your hands are full: the ${this.carry.g.name} first.`); Audio.dry && Audio.dry(); return; }
      it.taken = true;
      this.noise(C, K.noise.lift);
      this.carry = { g: this.goods(Lt, C, Lt.name, Lt.v$), mesh: Lt.mesh };
      this.haul(C, Lt.v$);
      HUD.hint('burgCarry', 'Both hands full: you can only walk with it. Out to a car and E at the trunk to load it (a van takes the most). Drop it and it breaks.');
      HUD.toast(`The ${Lt.name}: worth about ${fmtMoney(Lt.v$)}. Heavy.`);
      return;
    }
    if (this.pocketBulk() + Lt.bulk > K.pockets) { HUD.toast(`No room in your bag for the ${Lt.name}. Stash what you've got in a car.`); Audio.dry && Audio.dry(); return; }
    it.taken = true;
    this.noise(C, K.noise.take);
    S.pockets.push(this.goods(Lt, C, Lt.name, Lt.v$));
    this.haul(C, Lt.v$);
    if (Lt.mesh) { this.dropMesh(Lt.mesh); Lt.mesh = null; }
    Audio.pickup && Audio.pickup();
    HUD.toast(`The ${Lt.name} goes in your bag (worth about ${fmtMoney(Lt.v$)})`);
  },
  haul(C, v) {
    const st = C.st, S = this.S();
    st.haul += v;
    if (!st.counted) { st.counted = true; S.houses++; S.done[C.i] = C.id; }
    S.best = Math.max(S.best, st.haul);
  },
  // ---------- carrying the big things ----------
  carryTick(dt) {
    const Cy = this.carry, Pl = Player; if (!Cy) return;
    if (Game.over || Pl.rag || Pl.state === 'swim' || Pl.state === 'getup') { this.drop(); return; }
    if (Pl.vehicle) {
      const v = Pl.vehicle;
      if (this.space(v) >= Cy.g.bulk) { this.load(v).push(Cy.g); HUD.toast(`The ${Cy.g.name} goes on the back seat`); this.dropMesh(Cy.mesh); this.carry = null; Pl.anim.reach = 0; }
      else this.drop();
      return;
    }
    const a = Pl.anim;
    if (Pl.state === 'foot') { a.reach = 0.85; a.reachArm = 2; }
    const J = Pl.rig.pts, m = Cy.mesh;
    if (!m) return;
    const mx = (J[J_WRL * 3] + J[J_WRR * 3]) / 2, my = (J[J_WRL * 3 + 1] + J[J_WRR * 3 + 1]) / 2, mz = (J[J_WRL * 3 + 2] + J[J_WRR * 3 + 2]) / 2;
    m.visible = true;
    m.position.set(mx + Math.sin(Pl.h) * 0.06, my - (Cy.g.kind === 'tv' ? 0.42 : 0.05), mz + Math.cos(Pl.h) * 0.06);
    m.rotation.set(0, Pl.h, 0);
  },
  drop() {
    const Cy = this.carry, Pl = Player; if (!Cy) return;
    this.carry = null;
    this.dropMesh(Cy.mesh);
    Pl.anim.reach = 0;
    Audio.shatter && Audio.shatter(Pl.x, Pl.z, 0.8);
    if (this.inside && this.cur) this.noise(this.cur, BURGLARY.noise.drop);
    HUD.toast(`The ${Cy.g.name} slips out of your hands and smashes. Worthless now.`);
  },
  cap(v) { const T = BURGLARY.trunk, s = v.t.style; return T[s] !== undefined ? T[s] : 6; },
  load(v) { return v.burg || (v.burg = []); },
  space(v) { return this.cap(v) - this.load(v).reduce((a, g) => a + (g.bulk || 0), 0); },
  nearTrunk() {
    const Pl = Player; let best = null, bd = 1.6;
    for (const v of Vehicles.list) {
      if (v.removed || v.dead || v.t.air || v.t.boat || v.t.moto || v.t.tracked || v.ai) continue;
      if (Math.abs(v.x - Pl.x) > 9 || Math.abs(v.z - Pl.z) > 9) continue;
      const s = v.local(0, -v.t.L / 2 - 0.7), d = Math.hypot(s[0] - Pl.x, s[1] - Pl.z);
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  },
  trunkText(v) {
    const sp = this.space(v), van = /van|pickup|boxtruck/.test(v.t.style), where = van ? `the back of the ${v.t.name}` : `the ${v.t.name}'s trunk`;
    if (this.carry) return sp >= this.carry.g.bulk ? `Load the ${this.carry.g.name} into ${where} (room for ${sp} of ${this.cap(v)})` : `No room for the ${this.carry.g.name} in ${where}: leave it by the car`;
    const sm = this.S().pockets.filter(g => g.bulk > 0);
    return sm.length ? `Stash ${this.list(sm.map(g => 'the ' + g.name))} in ${where}` : null;
  },
  trunkAct(v) {
    const Pl = Player;
    if (this.carry) {
      const Cy = this.carry;
      if (this.space(v) < Cy.g.bulk) { this.carry = null; this.dropMesh(Cy.mesh); Pl.anim.reach = 0; HUD.toast(`No room: you leave the ${Cy.g.name} on the curb.`); return; }
      this.load(v).push(Cy.g); this.carry = null; this.dropMesh(Cy.mesh); Pl.anim.reach = 0;
      Audio.thud && Audio.thud(Pl.x, Pl.z);
      HUD.toast(`The ${Cy.g.name} is in. Room for ${this.space(v)} more.`);
      HUD.hint('burgFence', 'Fence it at a pawn shop: at the counter by day, or knock at the door after hours (he pays less). Hot goods (the last twelve hours) fetch less.');
      return;
    }
    const S = this.S(), put = [];
    for (const g of S.pockets.slice()) if (g.bulk > 0 && this.space(v) >= g.bulk) { this.load(v).push(g); S.pockets.splice(S.pockets.indexOf(g), 1); put.push(g.name); }
    HUD.toast(put.length ? `Stashed in the car: ${this.list(put)}` : 'No room in there.');
  },
  list(L) { return L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}`; },
  // cuffed or knocked out: what's in your hands and your pockets is gone
  lost() {
    if (this.carry) { this.dropMesh(this.carry.mesh); this.carry = null; }
    if (this.mini) this.closeMini();
    const S = this.S(); if (S.pockets.length) { S.pockets.length = 0; Game.later(3, () => HUD.toast('The stolen goods you had on you are gone.')); }
  },
  // ---------- fencing: the pawn shops ----------
  pawns() { return this._pawns || (this._pawns = Shops.list.filter(s => s.name === 'PAWN SHOP')); },
  doorOut(s) { const dx = s.door.x - s.inn.x, dz = s.door.z - s.inn.z, l = Math.hypot(dx, dz) || 1; return [s.door.x + dx / l * 0.9, s.door.z + dz / l * 0.9]; },
  pawnDoor() {
    const Pl = Player; if (Pl.vehicle || Pl.state !== 'foot') return null;
    for (const s of this.pawns()) { if (Shops.open(s)) continue; const [x, z] = this.doorOut(s); if (d2(x, z, Pl.x, Pl.z) < 1.6 * 1.6) return s; }
    return null;
  },
  fenceable() {
    const out = [], Pl = Player, S = this.S();
    for (const g of S.pockets) out.push({ g, v: null });
    for (const v of Vehicles.list) if (v.burg && v.burg.length && !v.removed && !v.dead && d2(v.x, v.z, Pl.x, Pl.z) < 32 * 32) for (const g of v.burg) out.push({ g, v });
    return out;
  },
  hot(g) { return this.hours() - g.t < BURGLARY.hotH; },
  offer(g, night) { const K = BURGLARY, k = typeof Crim !== 'undefined' && Crim.fenceK ? Crim.fenceK() : 1; return Math.max(5, Math.round(g.v * K.rate[this.hot(g) ? 0 : 1] * (night ? K.nightK : 1) * k / 5) * 5); },
  offerAll(L, night) { return L.reduce((a, en) => a + this.offer(en.g, night), 0); },
  fenceMenu(night, other) {
    if (Police.heatLevel > 0) { HUD.toast(night ? '"Not with the police after you. Get away from my door."' : '"Not with the police after you. Come back when it\'s quiet."'); Audio.dry && Audio.dry(); return; }
    const cap = s => s[0].toUpperCase() + s.slice(1);
    HUD.openShop('custom', {
      title: night ? 'Pawn shop: the door' : 'Pawn shop',
      sub: () => night ? 'The shutter goes up a foot. "After hours costs you. What have you got?"' : 'He looks it over. Hot (the last twelve hours) he pays less; give it a day and he pays more.',
      items: () => {
        const L = this.fenceable(), out = [];
        if (L.length > 1) out.push({ id: 'burgAll', name: 'Sell it all', desc: `${L.length} things, about ${fmtMoney(L.reduce((a, en) => a + en.g.v, 0))} new`, price: 0, btnText: fmtMoney(this.offerAll(L, night)), keepOpen: false, custom: () => { for (const en of this.fenceable()) this.sell(en, night); } });
        for (const en of L.slice().sort((a, b) => b.g.v - a.g.v)) out.push({ id: 'burgOne', name: cap(en.g.name), desc: `${this.hot(en.g) ? 'Hot' : 'Cooled off'} · ${en.v ? 'in the car outside' : 'on you'} · worth about ${fmtMoney(en.g.v)}`, price: 0, btnText: fmtMoney(this.offer(en.g, night)), keepOpen: true, custom: () => this.sell(en, night) });
        if (other) out.push({ id: 'burgOther', name: 'Something else', desc: 'Jewellery from the shops, marked notes, what he keeps under the counter', price: 0, btnText: 'Ask', keepOpen: false, custom: () => Game.later(0.02, other) });
        return out;
      },
    });
  },
  sell(en, night) {
    const pay = this.offer(en.g, night), S = this.S();
    if (en.v) { const i = en.v.burg.indexOf(en.g); if (i < 0) return; en.v.burg.splice(i, 1); }
    else { const i = S.pockets.indexOf(en.g); if (i < 0) return; S.pockets.splice(i, 1); }
    Game.addCash(pay); Audio.cash && Audio.cash();
    S.take += pay; S.fenced += pay;
    Save.write();
    HUD.toast(`The ${en.g.name}: ${fmtMoney(pay)}`);
    if (!this.fenceable().length && HUD.shopOpen) HUD.closeShop();
  },
  // ---------- E: what it does here ----------
  exitAt(C) {
    const Pl = Player, Pn = this.plan(C);
    for (const en of Pn.entries) { const [x, z] = this.W(C, en.in[0], en.in[1]); if (d2(x, z, Pl.x, Pl.z) < 1.0 * 1.0) return en; }
    return null;
  },
  panelAt(C) {
    if (!C.alarm) return false;
    const a = C.st.alarm; if (a !== 'count' && a !== 'ring') return false;
    const Pn = this.plan(C), [x, z] = this.W(C, Pn.panel.use[0], Pn.panel.use[1]);
    return d2(x, z, Player.x, Player.z) < 1.0;
  },
  promptE(key) {
    if (!this.ready || this.mini || Player.vehicle || Player.state !== 'foot') return null;
    const C = this.cur;
    if (this.inside && C) {
      if (this.panelAt(C)) return `${key('E')} Alarm panel: key in the code${C.st.alarm === 'count' ? ` (${Math.ceil(C.st.alarmT)} s)` : ''}`;
      const ex = this.exitAt(C);
      if (ex) return ex.kind === 'win' ? (this.carry ? `The ${this.carry.g.name} won't go through a window: use a door` : `${key('E')} Climb out the window`) : `${key('E')} Out the ${ex.kind === 'back' ? 'back' : 'front'} door`;
      const Lt = this.lootNear();
      if (Lt) return Lt.big && this.carry ? this.lootText(Lt) : `${key('E')} ${this.lootText(Lt)}`;
      return null;
    }
    if (this.carry || this.pocketBulk() > 0) { const v = this.nearTrunk(); if (v) { const t = this.trunkText(v); if (t) return `${key('E')} ${t}`; } }
    const at = this.entryAt();
    if (at) { const { C: Cq, en } = at; return Cq.st.opened[en.kind] ? `${key('E')} ${en.name}: go back in` : this.canEnter(Cq) ? `${key('E')} ${en.name}: pick it or force it` : `${en.name}: not in daylight`; }
    const s = this.pawnDoor();
    if (s) { const L = this.fenceable(); return L.length ? `${key('E')} Knock at the pawn shop (after hours, he buys for less)` : null; }
    return null;
  },
  interact() {
    if (!this.ready) return false;
    if (this.mini) return true;
    if (Player.vehicle || Player.state !== 'foot') return false;
    const C = this.cur;
    if (this.inside && C) {
      if (this.panelAt(C)) { this.startPad(C); return true; }
      const ex = this.exitAt(C);
      if (ex) { if (ex.kind === 'win' && this.carry) { HUD.toast(`The ${this.carry.g.name} won't go through a window. Use a door.`); return true; } this.out(C, ex); return true; }
      const Lt = this.lootNear();
      if (Lt) { this.take(Lt); return true; }
      return false;
    }
    if (this.carry || this.pocketBulk() > 0) { const v = this.nearTrunk(); if (v && this.trunkText(v)) { this.trunkAct(v); return true; } }
    const at = this.entryAt();
    if (at) { this.entryMenu(at.C, at.en); return true; }
    const s = this.pawnDoor();
    if (s && this.fenceable().length) { this.fenceMenu(true, null); return true; }
    return false;
  },
  // ---------- the HUD: the noise meter (inside), what you can tell from outside (casing), what you carry ----------
  hudInit() {
    const feed = $('feed'); if (!feed) return;
    const el = this.chip = document.createElement('div');
    el.className = 'tdchip plate'; el.id = 'burgChip'; el.hidden = true;
    el.innerHTML = '<b></b><div style="width:150px;height:7px;margin:3px 0 2px;background:rgba(255,255,255,.14);border-radius:4px;overflow:hidden;position:relative"><i style="position:absolute;left:0;top:0;bottom:0;width:0;background:#7be093;border-radius:4px"></i></div><small style="white-space:pre-line;line-height:1.35"></small>';
    feed.parentNode.insertBefore(el, feed);
  },
  casing() {
    const Pl = Player;
    if (this.inside || Pl.vehicle || Pl.state !== 'foot' || !this.isNight()) return null;
    for (const C of this.cands) {
      const h = C.h, dx = Math.max(h.x0 - Pl.x, 0, Pl.x - h.x1), dz = Math.max(h.z0 - Pl.z, 0, Pl.z - h.z1);
      if (dx * dx + dz * dz < 16 * 16) return C;
    }
    return null;
  },
  caseLines(C) {
    const s = C.drive, car = s && s.car && s.car !== 'skip' && !s.car.removed && d2(s.car.x, s.car.z, s.x, s.z) < 16;
    const out = [];
    out.push(C.st.lightK > 0.3 ? 'A light on inside: someone\'s up' : C.home ? 'Lights out: they\'re in bed' : 'Dark, blinds down: nobody about');
    out.push(!s ? 'No drive: can\'t tell if anyone\'s home' : car ? 'A car in the drive: someone\'s home' : 'Nothing in the drive');
    out.push(C.alarm ? 'An alarm box on the wall' : 'No alarm box you can see');
    if (C.rich) out.push('Money: more worth taking');
    return out;
  },
  hudTick() {
    const el = this.chip; if (!el) return;
    const C = this.cur, S = this.S();
    let title = '', sub = '', bar = -1, col = '#7be093';
    if (this.mini) { el.hidden = true; return; }
    if (this.inside && C) {
      const st = C.st, k = clamp(st.noise / (100 * C.sleep), 0, 1);
      bar = k; col = k < 0.45 ? '#7be093' : k < 0.75 ? '#e8c45a' : '#e8574a';
      title = st.alarm === 'ring' ? 'Alarm ringing' : C.res ? (C.res.mode === 'spotted' ? 'Seen' : 'Someone\'s up') : `Noise: ${k < 0.3 ? 'quiet' : k < 0.6 ? 'careful' : k < 0.85 ? 'loud' : 'too loud'}`;
      const lines = [];
      if (st.alarm === 'count') lines.push(`Alarm: ${Math.ceil(st.alarmT)} s to the panel by the front door`);
      if (this.carry) lines.push(`Carrying the ${this.carry.g.name}`);
      const pk = S.pockets.filter(g => g.bulk > 0);
      if (pk.length) lines.push(`Bag: ${pk.map(g => g.name).join(', ')} (${this.pocketBulk()} of ${BURGLARY.pockets})`);
      if (st.haul) lines.push(`Taken: ${fmtMoney(st.haul)} worth`);
      if (!lines.length) lines.push(Player.crouch ? 'Crouched: creeping' : 'Ctrl to crouch and creep');
      sub = lines.join('\n');
    } else if (this.carry) {
      title = `Carrying the ${this.carry.g.name}`; sub = 'Load it into a car: E at the trunk';
    } else {
      const Cq = this.casing();
      if (Cq) { title = 'Casing the house'; sub = this.caseLines(Cq).join('\n'); HUD.hint('burgCase', 'A house worth a look. Round the back: the back door, or a ground-floor window. Pick it quietly, or force it.'); }
    }
    if (!title) { if (!el.hidden) el.hidden = true; return; }
    el.hidden = false;
    const b = el.firstChild, bw = el.children[1], i = bw.firstChild, sm = el.lastChild;
    if (b.textContent !== title) b.textContent = title;
    if (sm.textContent !== sub) sm.textContent = sub;
    bw.style.display = bar >= 0 ? '' : 'none';
    if (bar >= 0) { i.style.width = Math.round(bar * 100) + '%'; i.style.background = col; }
  },
  // ---------- the map ----------
  blips() {
    if (!this.ready) return [];
    const out = [];
    if (this.isNight()) for (const C of this.cands) if (!C.st.counted || (this.cur === C)) out.push({ x: C.cx, z: C.cz, glyph: '', house: true, small: true, color: '#9fa8ff', name: 'A dark house', desc: C.st.counted ? 'You\'ve been in' : 'Lights out tonight. Case it from the street, then round the back' });
    if (this.fenceable().length && !(typeof Heist !== 'undefined' && Heist.bag() > 0)) for (const s of this.pawns()) out.push({ x: s.door.x, z: s.door.z, glyph: '$', color: '#e0c27a', small: true, name: 'Pawn shop', desc: Shops.open(s) ? 'Fences what you took from the houses' : 'Closed: knock at the door, he buys for less after hours' });
    return out;
  },
};
